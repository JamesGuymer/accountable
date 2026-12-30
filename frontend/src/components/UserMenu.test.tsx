import { screen, within } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { signOut } from '../api/session'
import { serve, show } from '../testTools'
import { UserMenu } from './UserMenu'

const page = document.documentElement
const MORGAN = { name: 'Morgan Ellis', email: 'morgan@accountable.example' }
const CASEY = { name: null, email: 'casey@accountable.example' }

const theme = (name: string) => screen.getByRole('menuitemradio', { name })

/** Shows the menu's button for the person, and opens the menu once their initials are in. */
async function openMenu(me: object, initials: string) {
  serve({ 'GET /api/me': me })
  const user = show(<UserMenu />)
  const button = await screen.findByRole('button', { name: 'User menu' })
  await within(button).findByText(initials)
  await user.click(button)
  return user
}

beforeEach(() => {
  localStorage.clear()
  delete page.dataset.mode
})

test('the button shows the initials, and the menu starts with the name and the email', async () => {
  await openMenu(MORGAN, 'ME')
  const menu = screen.getByRole('menu')
  expect(menu).toHaveTextContent(/^Morgan Ellismorgan@accountable\.exampleThemeLightDarkSystemSign out$/)
})

test('someone with no display name has the first letter of their email, and only the email in the menu', async () => {
  await openMenu(CASEY, 'C')
  expect(screen.getByRole('menu')).toHaveTextContent(/^casey@accountable\.exampleTheme/)
})

test('the current theme is marked, and choosing another changes the mode and is remembered', async () => {
  const user = await openMenu(MORGAN, 'ME')
  expect(theme('Light')).toBeChecked()
  expect(theme('Dark')).not.toBeChecked()
  await user.click(theme('Dark'))
  expect(page.dataset.mode).toBe('dark')
  expect(localStorage.getItem('accountable-mode')).toBe('dark')

  await user.click(screen.getByRole('button', { name: 'User menu' }))
  expect(theme('Dark')).toBeChecked()
  expect(theme('Light')).not.toBeChecked()
  await user.click(theme('System'))
  expect(localStorage.getItem('accountable-mode')).toBe('system')
  expect(page.dataset.mode).toBe('light')
})

test('a browser that chose a theme before opens with it marked', async () => {
  localStorage.setItem('accountable-mode', 'system')
  await openMenu(MORGAN, 'ME')
  expect(theme('System')).toBeChecked()
})

test('Sign out signs out', async () => {
  const user = await openMenu(MORGAN, 'ME')
  await user.click(screen.getByRole('menuitem', { name: 'Sign out' }))
  expect(signOut).toHaveBeenCalledOnce()
  expect(screen.queryByRole('menu')).toBeNull()
})

test('the menu works with the keyboard, and Escape closes it', async () => {
  serve({ 'GET /api/me': MORGAN })
  const user = show(<UserMenu />)
  const button = await screen.findByRole('button', { name: 'User menu' })
  button.focus()
  await user.keyboard('{Enter}')
  expect(theme('Light')).toHaveFocus()
  await user.keyboard('{ArrowDown}')
  expect(theme('Dark')).toHaveFocus()
  await user.keyboard('{Enter}')
  expect(page.dataset.mode).toBe('dark')

  await user.keyboard('{Enter}{ArrowDown}{ArrowDown}{ArrowDown}')
  expect(screen.getByRole('menuitem', { name: 'Sign out' })).toHaveFocus()
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('menu')).toBeNull()
  expect(signOut).not.toHaveBeenCalled()
})
