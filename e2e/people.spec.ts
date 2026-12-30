import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'
import { choose, signInAs, submit } from './forms'

const detail = (page: Page, term: string) =>
  page.locator('dl > div').filter({ has: page.getByText(term, { exact: true }) }).locator('dd')

const entry = (page: Page, panel: string, text: string) =>
  page.getByRole('region', { name: panel }).getByRole('listitem').filter({ hasText: text })

/** How many lines a piece of an element's text takes on the screen. */
const linesOf = (found: Locator, text: string) =>
  found.evaluate((element, text) => {
    const nodes = document.createTreeWalker(element, NodeFilter.SHOW_TEXT)
    while (nodes.nextNode()) {
      const node = nodes.currentNode as Text
      const start = node.data.indexOf(text)
      if (start < 0) continue
      const range = document.createRange()
      range.setStart(node, start)
      range.setEnd(node, start + text.length)
      return range.getClientRects().length
    }
  }, text)

/** Someone else takes over the browser. Emptying its storage ends the session, and the page stays at its address. */
async function switchTo(page: Page, name: string) {
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await signInAs(page, name)
}

test('a record shows who added it and who last changed it, or that it came with the sample', async ({ page }) => {
  await page.goto('/organizations/1')
  await expect(detail(page, 'Added by')).toHaveText('Sample data')
  await expect(detail(page, 'Last changed by')).toHaveText('Sample data')

  await page.goto('/organizations')
  await page.getByRole('button', { name: 'Add organization' }).click()
  await page.getByLabel('Name').fill('Aardvark Foods')
  await submit(page, 'Add organization')
  await page.getByRole('link', { name: 'Aardvark Foods' }).click()
  await expect(detail(page, 'Added by')).toHaveText('Alex Rivera')
  await expect(detail(page, 'Last changed by')).toHaveText('Alex Rivera')

  await switchTo(page, 'Morgan Ellis')
  await page.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByLabel('Industry').fill('Food and drink')
  await submit(page, 'Save')
  await expect(detail(page, 'Industry')).toHaveText('Food and drink')
  await expect(detail(page, 'Added by')).toHaveText('Alex Rivera')
  await expect(detail(page, 'Last changed by')).toHaveText('Morgan Ellis')
})

test('an activity shows who logged it, in the timeline and in recent activity', async ({ page }) => {
  await page.goto('/contacts/1')
  await switchTo(page, 'casey@accountable.example')
  await page.getByRole('button', { name: 'Log activity' }).click()
  await choose(page, 'Type', 'Call')
  await page.getByLabel('Description').fill('Rang about the survey')
  await submit(page, 'Log activity')
  await expect(entry(page, 'Timeline', 'Rang about the survey')).toContainText('casey@accountable.example')
  await expect(page.getByRole('region', { name: 'Timeline' }).getByText('Sample data').first()).toBeVisible()

  await page.goto('/')
  const latest = entry(page, 'Recent activity', 'Rang about the survey')
  await expect(latest).toContainText('casey@accountable.example')
  // The column is too narrow for the email on one line. It wraps after its @, and never inside a word.
  expect(await linesOf(latest, 'accountable.example')).toBe(1)
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByText('Sample data').first()).toBeVisible()
})
