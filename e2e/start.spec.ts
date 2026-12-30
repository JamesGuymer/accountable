import type { Page } from '@playwright/test'
import { networkInterfaces } from 'node:os'
import { testEnv } from './app'
import { expect, test } from './fixtures'

test('the app opens on the dashboard, and every section has sample data', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: 'Dashboard' })).toHaveAttribute('aria-current', 'page')
  await expect(page.getByRole('region', { name: 'Recent activity' }).getByRole('listitem')).toHaveCount(10)
  for (const [name, rows] of [
    ['Organizations', 25],
    ['Contacts', 50],
    ['Deals', 70],
  ] as const) {
    await page.getByRole('navigation').getByRole('link', { name }).click()
    await expect(page).toHaveURL(`/${name.toLowerCase()}`)
    await expect(page.getByRole('heading', { name, level: 1 })).toBeVisible()
    await expect(page.locator('tbody tr')).toHaveCount(rows)
  }
  await page.getByRole('navigation').getByRole('link', { name: 'Pipeline' }).click()
  for (const stage of ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost']) {
    await expect(page.getByRole('region', { name: stage }).getByRole('group').first()).toBeVisible()
  }
})

/** The hosts that the browser asks while it opens each page. */
async function hostsAsked(page: Page, paths: string[]) {
  const hosts = new Set<string>()
  page.on('request', (request) => hosts.add(new URL(request.url()).hostname))
  for (const path of paths) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
  }
  return [...hosts].filter(Boolean)
}

test('nothing is loaded from outside this computer', async ({ page }) => {
  expect(await hostsAsked(page, ['/', '/organizations', '/contacts', '/deals', '/pipeline'])).toEqual(['localhost'])
})

test.describe('signed out', () => {
  test.use({ storageState: { cookies: [], origins: [] } })

  test('the sign-in screen loads nothing from outside this computer either', async ({ page }) => {
    expect(await hostsAsked(page, ['/', '/deals/1'])).toEqual(['localhost'])
    await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Alex Rivera' })).toBeVisible()
  })
})

test("neither server answers on the computer's network address", async () => {
  const addresses = Object.values(networkInterfaces()).flat().filter((one) => one!.family === 'IPv4' && !one!.internal)
  const urls = addresses.flatMap((one) =>
    [testEnv.ACCOUNTABLE_WEB_PORT, testEnv.UVICORN_PORT].map((port) => `http://${one!.address}:${port}/`),
  )
  const answers = await Promise.allSettled(urls.map((url) => fetch(url, { signal: AbortSignal.timeout(2000) })))
  expect(answers.filter(({ status }) => status === 'fulfilled')).toEqual([])
})
