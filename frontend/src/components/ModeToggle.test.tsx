import { screen } from '@testing-library/react'
import { beforeEach, expect, test } from 'vitest'
import { show } from '../testTools'
import { ModeToggle } from './ModeToggle'

const page = document.documentElement

beforeEach(() => {
  localStorage.clear()
  delete page.dataset.mode
})

test('a click switches the mode and stores it, and another goes back', async () => {
  const user = show(<ModeToggle />)
  const toggle = screen.getByRole('button', { name: 'Switch to dark mode' })
  expect(toggle).toHaveTextContent('Dark')

  await user.click(toggle)
  expect(page.dataset.mode).toBe('dark')
  expect(localStorage.getItem('accountable-mode')).toBe('dark')
  expect(toggle).toHaveTextContent('Light')
  expect(toggle).toHaveAccessibleName('Switch to light mode')

  await user.click(toggle)
  expect(page.dataset.mode).toBe('light')
  expect(localStorage.getItem('accountable-mode')).toBe('light')
  expect(toggle).toHaveTextContent('Dark')
})

test('a page that opens in dark mode offers light mode', () => {
  page.dataset.mode = 'dark'
  show(<ModeToggle />)
  expect(screen.getByRole('button', { name: 'Switch to light mode' })).toHaveTextContent('Light')
})
