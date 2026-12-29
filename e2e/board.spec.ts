import type { Locator, Page } from '@playwright/test'
import type { ContactRow, DealRow } from '../frontend/src/api/types'
import { shortDate } from '../frontend/src/lib/dates'
import { expect, test } from './fixtures'
import { card, cardNames, cards, column, drag, refreshAfter, settled } from './drag'
import { choose, comeBack, dayFromNow, load, submit } from './forms'

const SOLAR = 'Solar canopy, Tidewater Brewing'

const openBoard = async (page: Page) => {
  await page.goto('/pipeline')
  await expect(cards(page, 'New').first()).toBeVisible()
}
const figure = (page: Page, name: string) => page.locator('dl div').filter({ hasText: name }).locator('dd')
const slowDown = async (page: Page) =>
  (await page.context().newCDPSession(page)).send('Emulation.setCPUThrottlingRate', { rate: 10 })
const middleOf = async (one: Locator) => {
  const { x, y, width, height } = (await one.boundingBox())!
  return { x: x + width / 2, y: y + height / 2 }
}
const labelOf = (deal: DealRow) => `${deal.name}, ${deal.organization_name}`

test.beforeEach(({ page }) => openBoard(page))

test('a card can be dropped at the top, middle and end of another column', async ({ page }) => {
  const [first, second, third] = await cardNames(page, 'New')
  const before = await cardNames(page, 'Proposal')

  await refreshAfter(page, () => drag(page, card(page, first), cards(page, 'Proposal').first(), { x: 0.5, y: 0.2 }))
  expect(await cardNames(page, 'Proposal')).toEqual([first, ...before])

  await refreshAfter(page, () => drag(page, card(page, second), card(page, before[1]), { x: 0.5, y: 0.2 }))
  expect(await cardNames(page, 'Proposal')).toEqual([first, before[0], second, ...before.slice(1)])

  await refreshAfter(page, () => drag(page, card(page, third), cards(page, 'Proposal').last(), { x: 0.5, y: 0.9 }))
  expect(await cardNames(page, 'Proposal')).toEqual([first, before[0], second, ...before.slice(1), third])
  expect(await cardNames(page, 'New')).not.toContain(first)
})

test('a card can be dropped in an empty column', async ({ page }) => {
  for (const deal of await load<DealRow[]>(page, 'deals')) {
    if (deal.stage === 'lost') await page.request.delete(`/api/deals/${deal.id}`)
  }
  await openBoard(page)
  const [name] = await cardNames(page, 'New')
  await expect(column(page, 'Lost').getByText('No deals')).toBeVisible()
  await refreshAfter(page, () => drag(page, card(page, name), column(page, 'Lost')))
  expect(await cardNames(page, 'Lost')).toEqual([name])
})

test('a card follows the pointer to where it stops, even on a slow computer', async ({ page }) => {
  // The pointer can reach a column while the card is still being drawn in the one before.
  await slowDown(page)
  const [name] = await cardNames(page, 'New')
  const from = await middleOf(card(page, name))
  const past = await middleOf(cards(page, 'Won').first())
  const to = await middleOf(cards(page, 'Lost').first())
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  await page.mouse.move(from.x + 6, from.y + 6)
  await page.mouse.move(past.x, past.y)
  await page.mouse.move(to.x, to.y)
  await expect.poll(() => cardNames(page, 'Lost')).toContain(name)
})

test('a card can be dropped higher and lower in its own column', async ({ page }) => {
  const [first, second, third, ...rest] = await cardNames(page, 'Qualified')
  await refreshAfter(page, () => drag(page, card(page, first), card(page, third), { x: 0.5, y: 0.6 }))
  expect(await cardNames(page, 'Qualified')).toEqual([second, third, first, ...rest])
  await refreshAfter(page, () => drag(page, card(page, first), card(page, second), { x: 0.5, y: 0.4 }))
  expect(await cardNames(page, 'Qualified')).toEqual([first, second, third, ...rest])
})

test('a card can be moved with the keyboard, and Escape puts it back', async ({ page }) => {
  const before = await cardNames(page, 'New')
  const moveRight = async (last: string) => {
    await card(page, before[0]).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    await expect.poll(() => cardNames(page, 'Qualified')).toContain(before[0])
    await page.keyboard.press(last)
    await settled(page)
  }
  await moveRight('Escape')
  expect(await cardNames(page, 'New')).toEqual(before)

  await refreshAfter(page, () => moveRight('Space'))
  expect(await cardNames(page, 'Qualified')).toContain(before[0])
  expect(await cardNames(page, 'New')).toEqual(before.slice(1))
})

test('clicking a name opens the deal, and dragging it moves the card', async ({ page }) => {
  const [first] = await cardNames(page, 'New')
  const link = card(page, first).getByRole('link')
  await drag(page, link, cards(page, 'Proposal').first(), { x: 0.5, y: -0.1 })
  await expect(page).toHaveURL('/pipeline')
  expect((await cardNames(page, 'Proposal'))[0]).toBe(first)

  await link.click()
  await expect(page).toHaveURL(/\/deals\/\d+$/)
})

test('the page scrolls while dragging to a column whose end is below the window', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 600 })
  const [first] = await cardNames(page, 'Proposal')
  const start = (await card(page, first).boundingBox())!
  await page.mouse.move(start.x + 100, start.y + 20)
  await page.mouse.down()
  await page.mouse.move(start.x + 90, start.y + 40)
  const target = (await column(page, 'New').boundingBox())!
  await page.mouse.move(target.x + 100, 590, { steps: 12 })
  await expect
    .poll(() => page.evaluate(() => innerHeight + scrollY >= document.documentElement.scrollHeight - 1), { timeout: 10_000 })
    .toBe(true)
  const last = (await cards(page, 'New').last().boundingBox())!
  await page.mouse.move(target.x + 100, last.y + last.height - 10, { steps: 5 })
  await page.waitForTimeout(150)
  await page.mouse.up()
  await settled(page)
  expect((await cardNames(page, 'New')).at(-1)).toBe(first)
})

test('the board keeps working when a deal is deleted elsewhere while its card is dragged', async ({ page }) => {
  const [first] = await cardNames(page, 'New')
  const deal = (await load<DealRow[]>(page, 'deals')).find((one) => labelOf(one) === first)!
  const start = (await card(page, first).boundingBox())!
  await page.mouse.move(start.x + 100, start.y + 20)
  await page.mouse.down()
  await page.mouse.move(start.x + 110, start.y + 40, { steps: 3 })
  await page.request.delete(`/api/deals/${deal.id}`)
  await comeBack(page, 'deals')
  await expect(card(page, first)).toHaveCount(0)
  const target = (await cards(page, 'Proposal').first().boundingBox())!
  await page.mouse.move(target.x + 100, target.y + 20, { steps: 5 })
  await page.mouse.up()

  await page.request.post('/api/deals', { data: { name: 'Wind turbine', value: 5000 } })
  await comeBack(page, 'deals')
  await expect(card(page, 'Wind turbine')).toBeVisible()
})

test('pointing at the block on a card shows its value and probability', async ({ page }) => {
  const tip = card(page, SOLAR).getByText('$74,000 at 75%')
  await expect(card(page, SOLAR)).toBeVisible()
  await expect(tip).toBeHidden()
  const { height } = (await card(page, SOLAR).boundingBox())!
  await card(page, SOLAR).hover({ position: { x: 20, y: height - 8 } })
  await expect(tip).toBeVisible()
})

test('every figure changes before the save has finished', async ({ page }) => {
  let finish = () => {}
  const waiting = new Promise<void>((resolve) => (finish = resolve))
  await page.route('**/move', async (route) => {
    await waiting
    await route.continue()
  })
  await expect(figure(page, 'Open pipeline')).toHaveText('$865,300')
  await expect(figure(page, 'Expected revenue')).toHaveText('$349,660')
  await expect(card(page, SOLAR)).toContainText('$74,000 at 75%')

  await drag(page, card(page, SOLAR), cards(page, 'New').first(), { x: 0.5, y: 0.2 })
  // Solar canopy, $74,000, goes from 75% to New's 10%.
  await expect(card(page, SOLAR)).toContainText('$74,000 at 10%')
  await expect(figure(page, 'Open pipeline')).toHaveText('$865,300')
  await expect(figure(page, 'Expected revenue')).toHaveText('$301,560')
  await expect(column(page, 'New')).toContainText('$276,700')
  await expect(column(page, 'New')).toContainText('7 deals')
  await expect(column(page, 'New')).toContainText('$27,670 expected')
  await expect(column(page, 'Negotiation')).toContainText('$117,900')
  await expect(column(page, 'Negotiation')).toContainText('3 deals')

  await refreshAfter(page, async () => finish())
  await expect(figure(page, 'Expected revenue')).toHaveText('$301,560')
  expect((await cardNames(page, 'New'))[0]).toBe(SOLAR)
})

test('winning a deal sets its date and makes its contact a customer, and reopening brings back the expected date', async ({
  page,
}) => {
  const contacts = await load<ContactRow[]>(page, 'contacts')
  const statusOf = (id: number) => contacts.find((contact) => contact.id === id)?.status
  const deal = (await load<DealRow[]>(page, 'deals')).find(
    (one) => one.stage === 'negotiation' && one.contact_id && statusOf(one.contact_id) !== 'customer',
  )!
  const name = labelOf(deal)
  await expect(card(page, name)).toContainText(shortDate(deal.expected_close_on!))

  await refreshAfter(page, () => drag(page, card(page, name), cards(page, 'Won').first(), { x: 0.5, y: 0.2 }))
  await expect(column(page, 'Won')).toContainText('Last 30 days')
  await expect(card(page, name)).toContainText(shortDate(dayFromNow(0)))
  expect((await load<ContactRow>(page, `contacts/${deal.contact_id}`)).status).toBe('customer')

  await refreshAfter(page, () => drag(page, card(page, name), cards(page, 'Negotiation').first(), { x: 0.5, y: 0.2 }))
  await expect(card(page, name)).toContainText(shortDate(deal.expected_close_on!))
  expect((await load<ContactRow>(page, `contacts/${deal.contact_id}`)).status).toBe('customer')
})

test('a deal added in a column starts at its stage and goes to the top', async ({ page }) => {
  await column(page, 'Proposal').getByRole('button', { name: 'Add a deal in Proposal' }).click()
  await expect(page.getByRole('combobox', { name: 'Stage' })).toContainText('Proposal')
  await expect(page.getByLabel('Probability of close (%)')).toHaveValue('50')
  await page.getByLabel('Name').fill('Wind turbine')
  await page.getByLabel('Value (US dollars)').fill('10000')
  await choose(page, 'Organization', 'Ashby Theatre')
  await submit(page, 'Add deal')
  expect((await cardNames(page, 'Proposal'))[0]).toBe('Wind turbine, Ashby Theatre')
  await expect(figure(page, 'Open pipeline')).toHaveText('$875,300')
})

test('late deals have a badge here and in the table, and a deal due today does not', async ({ page }) => {
  const deals = await load<DealRow[]>(page, 'deals')
  const negotiating = deals.find(({ name }) => name === 'Compressed air refit')!
  await page.request.patch(`/api/deals/${negotiating.id}`, { data: { expected_close_on: dayFromNow(0) } })
  const open = deals.filter(({ stage }) => !['won', 'lost'].includes(stage))
  const late = open.filter((deal) => deal.expected_close_on! < dayFromNow(0)).map(labelOf)
  expect(late.length).toBeGreaterThanOrEqual(3)

  await openBoard(page)
  const badged = page.getByRole('group').filter({ has: page.getByText('Late', { exact: true }) })
  expect(await badged.evaluateAll((all) => all.map((one) => one.getAttribute('aria-label')))).toEqual(
    expect.arrayContaining(late),
  )
  await expect(badged).toHaveCount(late.length)
  await page.goto('/deals')
  await expect(page.getByRole('row').filter({ has: page.getByText('Late', { exact: true }) })).toHaveCount(late.length)
})

test.describe('when a move cannot be saved', () => {
  test.use({ failsOnPurpose: true })

  test('the card goes back even on a slow computer', async ({ page }) => {
    // The failure can arrive before the board has finished the drop.
    await slowDown(page)
    await page.route('**/move', (route) => route.fulfill({ status: 500 }))
    const before = await cardNames(page, 'New')
    await drag(page, card(page, before[0]), cards(page, 'Proposal').first(), { x: 0.5, y: 0.2 })
    await expect(page.getByRole('alert')).toBeVisible()
    await expect.poll(() => cardNames(page, 'New')).toEqual(before)
  })

  test('the card goes back and the app says so, until the next move', async ({ page }) => {
    await page.route('**/move', (route) => route.fulfill({ status: 500 }))
    const before = await cardNames(page, 'New')
    await drag(page, card(page, before[0]), cards(page, 'Proposal').first(), { x: 0.5, y: 0.2 })
    await expect(page.getByRole('alert')).toContainText("That change couldn't be saved")
    await expect.poll(() => cardNames(page, 'New')).toEqual(before)
    await expect(figure(page, 'Expected revenue')).toHaveText('$349,660')

    await page.unroute('**/move')
    await refreshAfter(page, async () => {
      await drag(page, card(page, before[0]), cards(page, 'Proposal').first(), { x: 0.5, y: 0.2 })
      await expect(page.getByRole('alert')).toHaveCount(0)
    })
    expect((await cardNames(page, 'Proposal'))[0]).toBe(before[0])
  })

  test('only the move that failed goes back when there are several', async ({ page }) => {
    let fail = () => {}
    const waiting = new Promise<void>((resolve) => (fail = resolve))
    let moves = 0
    await page.route('**/move', async (route) => {
      if (++moves > 1) return route.continue()
      await waiting
      await route.fulfill({ status: 500 })
    })
    const [first, second] = await cardNames(page, 'New')
    await drag(page, card(page, first), cards(page, 'Proposal').first(), { x: 0.5, y: 0.2 })
    await page.waitForTimeout(300)
    await drag(page, card(page, second), cards(page, 'Qualified').first(), { x: 0.5, y: 0.2 })
    expect((await cardNames(page, 'Proposal'))[0]).toBe(first)
    expect((await cardNames(page, 'Qualified'))[0]).toBe(second)

    const saved = page.waitForResponse((response) => response.url().endsWith('/move') && response.ok())
    fail()
    await saved
    await expect(page.getByRole('alert')).toContainText("That change couldn't be saved")
    expect((await cardNames(page, 'New'))[0]).toBe(first)
    await page.reload()
    await expect(cards(page, 'New').first()).toBeVisible()
    expect((await cardNames(page, 'New'))[0]).toBe(first)
    expect((await cardNames(page, 'Qualified'))[0]).toBe(second)
  })
})
