import { expect, type Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('dialog')

/** Asks the API directly, to compare it with the screen. */
export const load = async <T>(page: Page, path: string): Promise<T> => (await page.request.get(`/api/${path}`)).json()

export async function choose(page: Page, field: string, option: string) {
  await page.getByRole('combobox', { name: field }).click()
  await page.getByRole('option', { name: option }).click()
}

export async function submit(page: Page, name: string) {
  await dialog(page).getByRole('button', { name }).click()
  await expect(dialog(page)).toHaveCount(0)
}

/** Reads what the dialog says will happen, then deletes. */
export async function confirmDelete(page: Page) {
  const asked = page.getByRole('alertdialog')
  const text = (await asked.innerText()).replace(/\s+/g, ' ')
  await asked.getByRole('button', { name: 'Delete' }).click()
  await expect(asked).toHaveCount(0)
  return text
}

/** Comes back to the window, which loads what is on the page again. */
export async function comeBack(page: Page, path: string) {
  const loaded = page.waitForResponse(`/api/${path}`)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange', { bubbles: true })))
  await loaded
}

/** A date counted from today, as a date field takes it. */
export const dayFromNow = (days: number) => {
  const now = new Date()
  const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + days, 12)
  return day.toISOString().slice(0, 10)
}
