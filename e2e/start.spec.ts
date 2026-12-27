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

test('nothing is loaded from outside this computer', async ({ page }) => {
  const hosts = new Set<string>()
  page.on('request', (request) => hosts.add(new URL(request.url()).hostname))
  for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline']) {
    await page.goto(path)
    await page.waitForLoadState('networkidle')
  }
  expect([...hosts].filter(Boolean)).toEqual(['localhost'])
})

test("neither server answers on the computer's network address", async () => {
  const addresses = Object.values(networkInterfaces()).flat().filter((one) => one!.family === 'IPv4' && !one!.internal)
  const urls = addresses.flatMap((one) =>
    [testEnv.ACCOUNTABLE_WEB_PORT, testEnv.UVICORN_PORT].map((port) => `http://${one!.address}:${port}/`),
  )
  const answers = await Promise.allSettled(urls.map((url) => fetch(url, { signal: AbortSignal.timeout(2000) })))
  expect(answers.filter(({ status }) => status === 'fulfilled')).toEqual([])
})
