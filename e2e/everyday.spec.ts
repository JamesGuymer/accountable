import type { Dashboard } from '../frontend/src/api/types'
import { money } from '../frontend/src/lib/money'
import { testEnv } from './app'
import { card, cards, column, drag, refreshAfter } from './drag'
import { expect, test } from './fixtures'
import { choose, dayFromNow, load, submit } from './forms'

test("a salesperson's day, from a new organization to a won deal on the dashboard", async ({ page }) => {
  const { headline: before } = await load<Dashboard>(page, 'dashboard')
  await page.goto('/')
  await page.getByRole('link', { name: 'Organizations' }).click()
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByLabel('Name').fill('Aardvark Foods')
  await submit(page, 'Add organization')
  await page.getByRole('link', { name: 'Aardvark Foods' }).click()

  await page.getByRole('button', { name: 'Add contact' }).click()
  await page.getByLabel('Name').fill('Zelda Quist')
  await submit(page, 'Add contact')
  await page.getByRole('link', { name: 'Zelda Quist' }).click()

  await page.getByRole('button', { name: 'Add deal' }).click()
  await page.getByLabel('Name').fill('Wind turbine')
  await page.getByLabel('Value (US dollars)').fill('40000')
  await page.getByLabel('Expected close date').fill(dayFromNow(30))
  await submit(page, 'Add deal')
  await page.getByRole('link', { name: 'Wind turbine' }).click()

  await page.getByRole('button', { name: 'Log activity' }).click()
  await choose(page, 'Type', 'Call')
  await page.getByLabel('Description').fill('Agreed to send a quote')
  await page.getByLabel('Follow-up date').fill(dayFromNow(0))
  await submit(page, 'Log activity')

  await page.getByRole('link', { name: 'Pipeline' }).click()
  const deal = card(page, 'Wind turbine, Aardvark Foods')
  await expect(column(page, 'New').getByRole('group', { name: 'Wind turbine' })).toBeVisible()
  for (const stage of ['Qualified', 'Proposal', 'Negotiation', 'Won']) {
    await refreshAfter(page, () => drag(page, deal, cards(page, stage).first(), { x: 0.5, y: 0.2 }))
    await expect(column(page, stage).getByRole('group', { name: 'Wind turbine' })).toBeVisible()
  }

  await page.getByRole('link', { name: 'Dashboard' }).click()
  const figures = page.getByRole('region', { name: 'Headline figures' })
  await expect(figures).toContainText(money(before.won_revenue + 40000))
  await expect(figures).toContainText(money(before.open_value))
  await expect(page.getByRole('region', { name: 'Recent activity' })).toContainText('Moved from Negotiation to Won')
  const followUp = page.getByRole('region', { name: 'Follow-ups' }).getByRole('listitem').filter({ hasText: 'Agreed to send a quote' })
  await expect(followUp).toContainText('Today')
  await followUp.getByRole('button', { name: 'Mark done' }).click()
  await expect(followUp).toHaveCount(0)

  await page.getByRole('link', { name: 'Contacts' }).click()
  await expect(page.getByRole('row').filter({ hasText: 'Zelda Quist' })).toContainText('Customer')
})

test('500 more deals all show in the table, and a search takes less than a second', async ({ page }) => {
  // Straight to the API, which keeps its connection. Through Vite, each request opens new ones, and thousands of
  // them at once can leave this computer short of ports.
  const api = `http://127.0.0.1:${testEnv.UVICORN_PORT}/api/deals`
  for (let number = 1; number <= 500; number++) {
    await page.request.post(api, { data: { name: `Extra deal ${number}`, value: number, stage: 'new' } })
  }
  await page.goto('/deals')
  await expect(page.locator('tbody tr')).toHaveCount(570)
  const start = Date.now()
  await page.getByRole('searchbox').fill('Extra deal 499')
  await expect(page.locator('tbody tr')).toHaveCount(1)
  expect(Date.now() - start).toBeLessThan(1000)
})
