import type { Locator, Page } from '@playwright/test'
import { resetData } from './app'
import { column } from './drag'
import { expect, test } from './fixtures'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const MIDNIGHT = 'rgb(7, 59, 76)'
const SEA_MIST = 'rgb(205, 216, 219)'

const toDark = (page: Page) => page.getByRole('navigation').getByRole('button', { name: 'Switch to dark mode' })
const toLight = (page: Page) => page.getByRole('navigation').getByRole('button', { name: 'Switch to light mode' })
const expectBackground = (one: Locator, color: string) => expect(one).toHaveCSS('background-color', color)

test.describe('on a device set to dark', () => {
  test.use({ colorScheme: 'dark' })

  test('the app starts in light mode, and the toggle switches every page', async ({ page }) => {
    await page.goto('/')
    await expect(toDark(page)).toHaveText('Dark')
    await expectBackground(page.locator('body'), LIGHT_PAGE)

    await toDark(page).click()
    await expectBackground(page.locator('body'), DARK_PAGE)
    for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/deals/1', '/nowhere']) {
      await page.goto(path)
      await expect(toLight(page)).toHaveText('Light')
      await expectBackground(page.locator('body'), DARK_PAGE)
    }

    await page.goto('/pipeline')
    const won = column(page, 'Won')
    const header = won.locator('div').filter({ has: page.getByRole('heading', { name: 'Won', level: 2 }) })
    await expectBackground(header, SEA_MIST)
    await expect(header).toHaveCSS('color', MIDNIGHT)
    await won.getByRole('button', { name: 'Add a deal in Won' }).click()
    await expectBackground(page.getByRole('dialog'), MIDNIGHT)
  })
})

test('the mode is remembered after a reload and a reset, and switching it keeps what was typed', async ({ page }) => {
  await page.goto('/organizations')
  await page.getByRole('searchbox').fill('hotel')
  await toDark(page).click()
  await expect(page.getByRole('searchbox')).toHaveValue('hotel')

  await page.reload()
  await expect(toLight(page)).toBeVisible()
  await expectBackground(page.locator('body'), DARK_PAGE)

  resetData()
  await page.reload()
  await expectBackground(page.locator('body'), DARK_PAGE)

  await toLight(page).click()
  await page.reload()
  await expect(toDark(page)).toBeVisible()
  await expectBackground(page.locator('body'), LIGHT_PAGE)
})

test('a page opened in dark mode is dark before the app has loaded', async ({ page }) => {
  await page.goto('/')
  await toDark(page).click()

  const held = Promise.withResolvers<void>()
  await page.route('**/src/main.tsx*', async (route) => {
    await held.promise
    await route.continue()
  })
  await page.reload({ waitUntil: 'commit' })
  await expectBackground(page.locator('body'), DARK_PAGE)
  await expect(page.locator('#root')).toBeEmpty()

  held.resolve()
  await expect(toLight(page)).toBeVisible()
})
