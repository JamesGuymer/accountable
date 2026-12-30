import { existsSync } from 'node:fs'
import { copy, resetData, startApp, stopApp, testEnv } from './app'
import { expect, test } from './fixtures'
import { signInAs, submit } from './forms'

test('the app fills a new database, keeps changes and the session when it restarts, and can be reset', async ({
  page,
}) => {
  test.setTimeout(60_000)
  const env = {
    ...testEnv,
    ACCOUNTABLE_DB: test.info().outputPath('restart.db'),
    UVICORN_PORT: String(8150 + copy),
    ACCOUNTABLE_WEB_PORT: String(5323 + copy),
  }
  const organizations = `http://localhost:${env.ACCOUNTABLE_WEB_PORT}/organizations`
  const sample = page.getByRole('link', { name: 'Ashby Theatre' })
  const renamed = page.getByRole('link', { name: 'Ashby Playhouse' })
  expect(existsSync(env.ACCOUNTABLE_DB)).toBe(false)

  let app = await startApp(env)
  try {
    await page.goto(organizations)
    await signInAs(page, 'Alex Rivera')
    await expect(page.locator('tbody tr')).toHaveCount(25)
    await page.getByRole('button', { name: 'Edit Ashby Theatre' }).click()
    await page.getByLabel('Name').fill('Ashby Playhouse')
    await submit(page, 'Save')
    await expect(renamed).toBeVisible()
    await page.goto('about:blank')

    await stopApp(app)
    app = await startApp(env)
    await page.goto(organizations)
    await expect(renamed).toBeVisible()
    await expect(sample).toHaveCount(0)

    resetData(env)
    await page.reload()
    await expect(sample).toBeVisible()
    await expect(renamed).toHaveCount(0)
    await page.goto('about:blank')
  } finally {
    await stopApp(app)
  }
})
