export type Mode = 'light' | 'dark'

/** The script in index.html reads this name too, as it runs before any module has loaded. */
const STORED_AS = 'accountable-mode'

/** The mode the page is in, which theme.css takes its colors from. */
export const currentMode = (): Mode => (document.documentElement.dataset.mode === 'dark' ? 'dark' : 'light')

/** Switches the whole page, and remembers the mode in this browser. */
export function setMode(mode: Mode) {
  document.documentElement.dataset.mode = mode
  localStorage.setItem(STORED_AS, mode)
}
