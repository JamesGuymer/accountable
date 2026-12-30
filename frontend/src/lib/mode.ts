export type Theme = 'light' | 'dark' | 'system'

/** The script in index.html reads this name too, as it runs before any module has loaded. */
const STORED_AS = 'accountable-mode'

/** The device's own setting, which System follows. */
const device = window.matchMedia('(prefers-color-scheme: dark)')

/** The theme this browser remembers. With nothing stored, or anything else, it's Light. */
export function currentTheme(): Theme {
  const stored = localStorage.getItem(STORED_AS)
  return stored === 'dark' || stored === 'system' ? stored : 'light'
}

/** Puts the page in the theme's mode, which theme.css takes its colors from. */
function show(theme: Theme) {
  const mode = theme === 'system' ? (device.matches ? 'dark' : 'light') : theme
  document.documentElement.dataset.mode = mode
}

/** Switches the whole page, and remembers the theme in this browser. */
export function setTheme(theme: Theme) {
  localStorage.setItem(STORED_AS, theme)
  show(theme)
}

// With System, the page follows the device as it changes. Light and Dark stay as they are.
device.addEventListener('change', () => show(currentTheme()))
