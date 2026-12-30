import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { send } from './forms'

const box = (page: Page) => page.getByRole('combobox', { name: 'Search organizations, contacts and deals' })
const results = (page: Page) => page.getByRole('listbox', { name: 'Results' })
const found = (page: Page, kind: string) => results(page).getByRole('group', { name: kind }).getByRole('option')

test('part of a name, in any case, finds each kind under its heading, and Enter opens the first', async ({ page }) => {
  await page.goto('/')
  await box(page).fill('ALL')
  await expect(found(page, 'Organizations').first()).toContainText('Calloway Logistics')
  await expect(found(page, 'Organizations').first()).toContainText('Logistics')
  await expect(found(page, 'Contacts')).toHaveCount(1)
  await expect(found(page, 'Contacts')).toContainText('Renee Calloway')
  await expect(found(page, 'Deals')).toHaveCount(5)
  await expect(found(page, 'Deals').first()).toContainText('Heat pump install')
  await expect(results(page).getByRole('group', { name: 'Deals' })).toContainText('and 2 more')
  await expect(results(page).getByRole('group').first()).toHaveAccessibleName('Organizations')

  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: 'Calloway Logistics', level: 1 })).toBeVisible()
  await expect(page).toHaveURL(/\/organizations\/\d+$/)
  await expect(box(page)).toHaveValue('')
  await expect(results(page)).toHaveCount(0)
})

test('an organization added a moment ago is found, and a click opens it', async ({ page }) => {
  await page.goto('/pipeline')
  await send(page, 'POST', 'organizations', { name: 'Aardvark Foods', industry: 'Food and drink' })
  await box(page).fill('aard')
  await expect(found(page, 'Organizations')).toHaveCount(1)
  await found(page, 'Organizations').click()
  await expect(page.getByRole('heading', { name: 'Aardvark Foods', level: 1 })).toBeVisible()
  await expect(box(page)).toHaveValue('')
})

test("the box is on every section and on a record's page, beside a table's own search", async ({ page }) => {
  for (const address of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/deals/1', '/nowhere']) {
    await page.goto(address)
    await box(page).fill('renee')
    await expect(found(page, 'Contacts')).toContainText('Renee Calloway')
  }
  await page.goto('/organizations')
  await page.getByRole('searchbox').fill('calloway')
  await expect(page.getByRole('row')).toHaveCount(2)
  await expect(results(page)).toHaveCount(0)
})

test('text that matches nothing says so, and Escape keeps the text', async ({ page }) => {
  await page.goto('/')
  await box(page).fill('xyz')
  await expect(page.getByText("Nothing matches 'xyz'")).toBeVisible()
  await box(page).fill('renee')
  await expect(found(page, 'Contacts')).toHaveCount(1)
  await page.keyboard.press('Escape')
  await expect(results(page)).toHaveCount(0)
  await expect(box(page)).toHaveValue('renee')
})
