import { beforeEach, expect, test } from 'vitest'
import { currentTheme, setTheme, type Theme } from './mode'

const page = document.documentElement

/** Changes the device's own setting, as its owner would in the system's settings. */
function setDevice(mode: 'light' | 'dark') {
  const device = window.matchMedia('(prefers-color-scheme: dark)')
  Object.assign(device, { matches: mode === 'dark' })
  device.dispatchEvent(new Event('change'))
}

beforeEach(() => {
  localStorage.clear()
  delete page.dataset.mode
})

test.each<[Theme, string]>([
  ['light', 'light'],
  ['dark', 'dark'],
])('%s sets the mode, is remembered and ignores the device', (theme, mode) => {
  setTheme(theme)
  expect(page.dataset.mode).toBe(mode)
  expect(localStorage.getItem('accountable-mode')).toBe(theme)
  expect(currentTheme()).toBe(theme)
  setDevice(theme === 'light' ? 'dark' : 'light')
  expect(page.dataset.mode).toBe(mode)
})

test("System takes the device's mode, and changes with it", () => {
  setDevice('dark')
  setTheme('system')
  expect(page.dataset.mode).toBe('dark')
  expect(localStorage.getItem('accountable-mode')).toBe('system')
  expect(currentTheme()).toBe('system')
  setDevice('light')
  expect(page.dataset.mode).toBe('light')
  setDevice('dark')
  expect(page.dataset.mode).toBe('dark')
})

test('going from System to Light stops following the device', () => {
  setTheme('system')
  setTheme('light')
  setDevice('dark')
  expect(page.dataset.mode).toBe('light')
})

test.each([null, 'purple', '', 'DARK'])('with %j stored, the theme is Light', (stored) => {
  if (stored !== null) localStorage.setItem('accountable-mode', stored)
  expect(currentTheme()).toBe('light')
})
