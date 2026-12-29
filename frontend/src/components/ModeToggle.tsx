import { Moon, Sun } from 'lucide-react'
import { useState } from 'react'
import { currentMode, setMode } from '../lib/mode'

/** Switches between light and dark mode. It shows the mode it switches to. */
export function ModeToggle() {
  const [mode, setShown] = useState(currentMode)
  const other = mode === 'light' ? 'dark' : 'light'
  const Icon = other === 'dark' ? Moon : Sun
  const switchMode = () => {
    setMode(other)
    setShown(other)
  }
  return (
    <button type="button" aria-label={`Switch to ${other} mode`} onClick={switchMode} className="group nav-item">
      <span className="nav-icon">
        <Icon size={20} strokeWidth={1.75} aria-hidden />
      </span>
      {other === 'dark' ? 'Dark' : 'Light'}
    </button>
  )
}
