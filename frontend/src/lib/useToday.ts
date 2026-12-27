import { useSyncExternalStore } from 'react'
import { today } from './dates'

function everyMinute(check: () => void) {
  const timer = setInterval(check, 60_000)
  return () => clearInterval(timer)
}

/** Today's date. A component that uses it is drawn again when the day changes. */
export const useToday = () => useSyncExternalStore(everyMinute, () => today())
