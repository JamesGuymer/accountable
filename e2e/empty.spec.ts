import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { choose, load, send, submit } from './forms'

const dialog = (page: Page, name: string) => page.getByRole('dialog', { name })
const add = (page: Page, name: string) => page.locator('main').getByRole('button', { name })

test.beforeEach(async ({ page }) => {
  for (const kind of ['organizations', 'contacts', 'deals']) {
    for (const { id } of await load<{ id: number }[]>(page, kind)) await send(page, 'DELETE', `${kind}/${id}`)
  }
})

test('every section says it is empty and offers the way to add something', async ({ page }) => {
  for (const [kind, noun] of [
    ['organizations', 'organization'],
    ['contacts', 'contact'],
    ['deals', 'deal'],
  ]) {
    await page.goto(`/${kind}`)
    const empty = page.locator('section').filter({ hasText: `No ${kind} yet` })
    await empty.getByRole('button', { name: `Add ${noun}` }).click()
    await expect(dialog(page, `Add ${noun}`)).toBeVisible()
  }

  await page.goto('/pipeline')
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']) {
    const column = page.getByRole('region', { name: stage, exact: true })
    await expect(column.getByText('No deals', { exact: true })).toBeVisible()
    await column.getByRole('button', { name: `Add a deal in ${stage}` }).click()
    await expect(page.getByRole('combobox', { name: 'Stage' })).toContainText(stage)
    await page.keyboard.press('Escape')
  }

  for (const [panel, text, table] of [
    ['Recent activity', 'No activity yet', 'contacts'],
    ['Follow-ups', 'No follow-ups to do', 'contacts'],
    ['Sales funnel', 'No deals with a value yet', 'deals'],
  ]) {
    await page.goto('/')
    const region = page.getByRole('region', { name: panel })
    await expect(region).toContainText(text)
    await region.getByRole('link').click()
    await expect(page).toHaveURL(`/${table}`)
  }
})

test('the lists and timelines of new records say they are empty and offer the way to add something', async ({ page }) => {
  await page.goto('/organizations')
  await add(page, 'Add organization').last().click()
  await page.getByLabel('Name').fill('Aardvark Foods')
  await submit(page, 'Add organization')
  await page.getByRole('link', { name: 'Aardvark Foods' }).click()
  await expect(page.getByText('No contacts yet')).toBeVisible()
  await expect(page.getByText('No deals yet')).toBeVisible()
  await add(page, 'Add contact').click()
  await page.getByLabel('Name').fill('Zelda Quist')
  await submit(page, 'Add contact')

  await page.getByRole('link', { name: 'Zelda Quist' }).click()
  await expect(page.getByText('No activity yet')).toBeVisible()
  await expect(page.getByText('No deals yet')).toBeVisible()
  await add(page, 'Add deal').click()
  await page.getByLabel('Name').fill('Wind turbine')
  await page.getByLabel('Value (US dollars)').fill('5000')
  await submit(page, 'Add deal')

  await page.getByRole('link', { name: 'Wind turbine' }).click()
  await expect(page.getByText('No activity yet')).toBeVisible()
  await add(page, 'Log activity').click()
  await choose(page, 'Type', 'Call')
  await page.getByLabel('Description').fill('Rang to say hello')
  await submit(page, 'Log activity')
  await expect(page.getByText('No activity yet')).toHaveCount(0)
})
