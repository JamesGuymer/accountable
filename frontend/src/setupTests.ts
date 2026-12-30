import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, vi } from 'vitest'
import * as session from './api/session'
import type { Session } from './api/session'

/** What the stand-in for session.ts knows. Every test starts signed in. */
const standIn = vi.hoisted(() => {
  let current: Session = { status: 'signedIn', ended: false }
  const watchers = new Set<() => void>()
  return {
    read: () => current,
    watch(tell: () => void) {
      watchers.add(tell)
      return () => void watchers.delete(tell)
    },
    become(status: Session['status'], ended = false) {
      current = { status, ended }
      watchers.forEach((tell) => tell())
    },
  }
})

// No unit test starts Supabase's client. A test changes the session as the app does, with signIn, signOut and
// endSession, and can give any of these another answer.
vi.mock('./api/session', async () => {
  const { useSyncExternalStore } = await import('react')
  return {
    get isLocalCopy() {
      return !window.accountable
    },
    useSession: vi.fn(() => useSyncExternalStore(standIn.watch, standIn.read)),
    signIn: vi.fn(async () => {
      standIn.become('signedIn')
      return null
    }),
    signOut: vi.fn(async () => standIn.become('signedOut')),
    endSession: vi.fn(() => standIn.become('signedOut', true)),
    accessToken: vi.fn(async () => 'a-token'),
    teammates: vi.fn(async () => ({
      password: 'accountable',
      teammates: [
        { name: 'Alex Rivera', email: 'alex@accountable.example' },
        { name: 'Morgan Ellis', email: 'morgan@accountable.example' },
        { name: null, email: 'casey@accountable.example' },
      ],
    })),
  }
})

// The device's own setting, which jsdom always gives as light. A test changes `matches` and sends a change, as the
// device does when its owner switches it to dark.
const device = Object.assign(new EventTarget(), { matches: false })
window.matchMedia = () => device as unknown as MediaQueryList

afterEach(() => {
  cleanup()
  device.matches = false
  vi.unstubAllGlobals()
  vi.useRealTimers()
  standIn.become('signedIn')
  Object.values(session).forEach((part) => vi.isMockFunction(part) && part.mockReset())
  delete window.accountable
})

// Radix's selects use these, and jsdom doesn't have them.
Element.prototype.hasPointerCapture = () => false
Element.prototype.scrollIntoView = () => {}
globalThis.ResizeObserver = class {
  observe() {}
  unobserve() {}
  disconnect() {}
}
