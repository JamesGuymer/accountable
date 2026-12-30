import type { Page } from '@playwright/test'
import type { DealRow } from '../frontend/src/api/types'
import { expect, test } from './fixtures'
import { ALEX, load, signIn } from './forms'

test.use({ storageState: { cookies: [], origins: [] } })

const ADDRESSES = ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/deals/1', '/nowhere']

// Every path in API-1.
const API_PATHS = [
  ...['organizations', 'contacts', 'deals'].flatMap((kind) => [
    ['GET', kind],
    ['POST', kind],
    ['GET', `${kind}/1`],
    ['PATCH', `${kind}/1`],
    ['DELETE', `${kind}/1`],
  ]),
  ['POST', 'deals/1/move'],
  ['GET', 'contacts/1/timeline'],
  ['GET', 'deals/1/timeline'],
  ['POST', 'activities'],
  ['PATCH', 'activities/1'],
  ['DELETE', 'activities/1'],
  ['GET', 'dashboard'],
  ['GET', 'search?q=wind'],
  ['GET', 'me'],
]

const signInButton = (page: Page) => page.getByRole('button', { name: 'Sign in' })

test('signed out, every address shows the sign-in screen and every API path refuses', async ({ page }) => {
  for (const address of ADDRESSES) {
    await page.goto(address)
    await expect(signInButton(page)).toBeVisible()
    await expect(page.getByRole('navigation')).toHaveCount(0)
    await expect(page).toHaveURL(address)
  }
  for (const [method, path] of API_PATHS) {
    const response = await page.request.fetch(`/api/${path}`, { method })
    expect([method, path, response.status()]).toEqual([method, path, 401])
    expect(await response.json()).toEqual({ detail: 'Sign in to carry on.' })
  }
})

test("signing in at a deal's address opens that deal, and lasts through a reload and in a second tab", async ({
  page,
  context,
}) => {
  const [deal] = await load<DealRow[]>(page, 'deals')
  await page.goto(`/deals/${deal.id}`)
  await signIn(page)
  await expect(page.getByRole('heading', { name: deal.name, level: 1 })).toBeVisible()
  await expect(page).toHaveURL(`/deals/${deal.id}`)

  await page.reload()
  await expect(page.getByRole('heading', { name: deal.name, level: 1 })).toBeVisible()

  const secondTab = await context.newPage()
  await secondTab.goto('/organizations')
  await expect(secondTab.getByRole('heading', { name: 'Organizations', level: 1 })).toBeVisible()
})

test.describe('when signing in is refused', () => {
  // The browser logs each refusal as an error.
  test.use({ failsOnPurpose: true })

  test('a wrong password shows the message and keeps the email', async ({ page }) => {
    await page.goto('/')
    await signIn(page, ALEX, 'not the password')
    await expect(page.getByRole('alert')).toHaveText("That email and password don't match")
    await expect(page.getByLabel('Email')).toHaveValue(ALEX)
    await expect(signInButton(page)).toBeEnabled()
  })

  test('with the stored session emptied, the next load says that the session ended', async ({ page }) => {
    await page.goto('/organizations')
    await signIn(page)
    await expect(page.getByRole('heading', { name: 'Organizations', level: 1 })).toBeVisible()

    await page.evaluate(() => localStorage.clear())
    await page.getByRole('navigation').getByRole('link', { name: 'Contacts' }).click()
    await expect(page.getByText("You've been signed out. Sign in again to carry on.")).toBeVisible()

    await signIn(page)
    await expect(page.getByRole('heading', { name: 'Contacts', level: 1 })).toBeVisible()
  })
})
