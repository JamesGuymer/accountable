import { expect, type Page } from '@playwright/test'

const dialog = (page: Page) => page.getByRole('dialog')

export const ALEX = 'alex@accountable.example'
export const PASSWORD = 'accountable'

let token: Promise<string> | undefined

/** A token for Alex Rivera, from the stand-in's own sign-in request. One lasts the whole run. */
async function asAlex(page: Page) {
  token ??= page.request
    .post('/auth/v1/token?grant_type=password', { data: { email: ALEX, password: PASSWORD } })
    .then(async (response) => (await response.json()).access_token)
  return { Authorization: `Bearer ${await token}` }
}

/** Asks the API directly, to compare it with the screen. */
export const load = async <T>(page: Page, path: string): Promise<T> =>
  (await page.request.get(`/api/${path}`, { headers: await asAlex(page) })).json()

/** Saves through the API directly, as Alex Rivera. The path is under /api, unless it's a whole address. */
export async function send(page: Page, method: string, path: string, data?: unknown) {
  const address = path.startsWith('http') ? path : `/api/${path}`
  return page.request.fetch(address, { method, data, headers: await asAlex(page) })
}

/** Signs in through the form. */
export async function signIn(page: Page, email = ALEX, password = PASSWORD) {
  await page.getByLabel('Email').fill(email)
  await page.getByLabel('Password').fill(password)
  await page.getByRole('button', { name: 'Sign in' }).click()
}

/** Signs in as one of the local copy's made-up teammates, by choosing them from the list on the sign-in screen. */
export async function signInAs(page: Page, name: string) {
  await page.getByRole('button', { name }).click()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
}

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
