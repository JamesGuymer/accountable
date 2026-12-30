import type { Locator, Page } from '@playwright/test'
import { resetData } from './app'
import { column } from './drag'
import { expect, test } from './fixtures'
import { signInAs } from './forms'

const LIGHT_PAGE = 'rgb(240, 244, 245)'
const DARK_PAGE = 'rgb(4, 35, 46)'
const MIDNIGHT = 'rgb(7, 59, 76)'
const SEA_MIST = 'rgb(205, 216, 219)'

const menuButton = (page: Page) => page.getByRole('button', { name: 'User menu' })
const theme = (page: Page, name: string) => page.getByRole('menuitemradio', { name })
const signInButton = (page: Page) => page.getByRole('button', { name: 'Sign in' })
const expectBackground = (one: Locator, color: string) => expect(one).toHaveCSS('background-color', color)
const expectPage = (page: Page, color: string) => expectBackground(page.locator('body'), color)

async function chooseTheme(page: Page, name: string) {
  await menuButton(page).click()
  await theme(page, name).click()
  await expect(page.getByRole('menu')).toHaveCount(0)
}

async function signOut(page: Page) {
  await menuButton(page).click()
  await page.getByRole('menuitem', { name: 'Sign out' }).click()
  await expect(signInButton(page)).toBeVisible()
}

/** Loads the page again with the app's code held back, to see it before anything has been drawn. */
async function reloadWithoutTheApp(page: Page) {
  const held = Promise.withResolvers<void>()
  await page.route('**/src/main.tsx*', async (route) => {
    await held.promise
    await route.continue()
  })
  await page.reload({ waitUntil: 'commit' })
  await expect(page.locator('#root')).toBeEmpty()
  return held.resolve
}

test.describe('on a device set to dark', () => {
  test.use({ colorScheme: 'dark' })

  test('the app starts on Light, System follows the device and Dark is on every page', async ({ page }) => {
    await page.goto('/')
    await expectPage(page, LIGHT_PAGE)
    await menuButton(page).click()
    await expect(theme(page, 'Light')).toBeChecked()

    await theme(page, 'System').click()
    await expectPage(page, DARK_PAGE)
    await page.emulateMedia({ colorScheme: 'light' })
    await expectPage(page, LIGHT_PAGE)
    await page.emulateMedia({ colorScheme: 'dark' })
    await expectPage(page, DARK_PAGE)
    await page.reload()
    await expectPage(page, DARK_PAGE)
    await menuButton(page).click()
    await expect(theme(page, 'System')).toBeChecked()

    await page.emulateMedia({ colorScheme: 'light' })
    await theme(page, 'Dark').click()
    for (const path of ['/', '/organizations', '/contacts', '/deals', '/pipeline', '/deals/1', '/nowhere']) {
      await page.goto(path)
      await expect(menuButton(page)).toBeVisible()
      await expectPage(page, DARK_PAGE)
    }

    await page.goto('/pipeline')
    const won = column(page, 'Won')
    const header = won.locator('div').filter({ has: page.getByRole('heading', { name: 'Won', level: 2 }) })
    await expectBackground(header, SEA_MIST)
    await expect(header).toHaveCSS('color', MIDNIGHT)
    await expectBackground(menuButton(page), SEA_MIST)
    await expect(menuButton(page)).toHaveCSS('color', MIDNIGHT)
    await won.getByRole('button', { name: 'Add a deal in Won' }).click()
    await expectBackground(page.getByRole('dialog'), MIDNIGHT)
  })
})

test('the theme is remembered after a reload, a reset and signing out, and choosing it keeps what was typed', async ({
  page,
}) => {
  await page.goto('/organizations')
  await page.getByRole('searchbox').fill('hotel')
  await chooseTheme(page, 'Dark')
  await expect(page.getByRole('searchbox')).toHaveValue('hotel')
  await expectPage(page, DARK_PAGE)

  await page.reload()
  await expectPage(page, DARK_PAGE)
  await menuButton(page).click()
  await expect(theme(page, 'Dark')).toBeChecked()
  await page.keyboard.press('Escape')

  resetData()
  await page.reload()
  await expectPage(page, DARK_PAGE)

  await signOut(page)
  await expectPage(page, DARK_PAGE)
  await signInAs(page, 'Morgan Ellis')
  await expectPage(page, DARK_PAGE)

  await chooseTheme(page, 'Light')
  await page.reload()
  await expect(menuButton(page)).toBeVisible()
  await expectPage(page, LIGHT_PAGE)
})

test('a page opened in dark mode is dark before the app has loaded, and so is the sign-in screen', async ({ page }) => {
  await page.goto('/')
  await chooseTheme(page, 'Dark')

  const letTheAppLoad = await reloadWithoutTheApp(page)
  await expectPage(page, DARK_PAGE)
  letTheAppLoad()
  await signOut(page)

  const letItLoadAgain = await reloadWithoutTheApp(page)
  await expectPage(page, DARK_PAGE)
  letItLoadAgain()
  await expect(signInButton(page)).toBeVisible()
  await expectPage(page, DARK_PAGE)
})

test('Sign out reaches every tab, and the next person to sign in sees their own name', async ({ page, context }) => {
  await page.goto('/deals')
  await expect(menuButton(page)).toHaveText('AR')
  const secondTab = await context.newPage()
  await secondTab.goto('/contacts')
  await expect(secondTab.getByRole('heading', { name: 'Contacts', level: 1 })).toBeVisible()

  await signOut(page)
  await expect(page.getByRole('navigation')).toHaveCount(0)
  await expect(page.getByText("You've been signed out")).toHaveCount(0)
  await expect(signInButton(secondTab)).toBeVisible()
  await expect(secondTab.getByRole('navigation')).toHaveCount(0)

  await signInAs(page, 'Morgan Ellis')
  await expect(page.getByRole('heading', { name: 'Deals', level: 1 })).toBeVisible()
  await expect(menuButton(page)).toHaveText('ME')
  await menuButton(page).click()
  await expect(page.getByRole('menu')).toContainText('Morgan Ellis')
  await expect(page.getByRole('menu')).toContainText('morgan@accountable.example')
  await expect(menuButton(secondTab)).toHaveText('ME')
})

test('the menu opens and closes with the keyboard', async ({ page }) => {
  await page.goto('/')
  await menuButton(page).focus()
  await page.keyboard.press('Enter')
  await expect(theme(page, 'Light')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(theme(page, 'Dark')).toBeFocused()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('menu')).toHaveCount(0)
  await expect(menuButton(page)).toBeFocused()
  await expectPage(page, LIGHT_PAGE)
})
