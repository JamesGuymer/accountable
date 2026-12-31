/**
 * The session with Supabase Auth, which the local copy stands in for at its own address. This is the only file that
 * uses Supabase's client, which keeps the session in the browser, renews its token and follows the other tabs.
 */
import { createClient, isAuthRetryableFetchError } from '@supabase/supabase-js'
import { useSyncExternalStore } from 'react'

declare global {
  interface Window {
    /** The shared app writes its settings into the page. The local copy's page has none. */
    accountable?: { supabaseUrl: string; supabasePublishableKey: string }
  }
}

/** `ended` is true when the API or Supabase refused the session, and not when the person signed out in any tab. */
export type Session = { status: 'loading' | 'signedIn' | 'signedOut'; ended: boolean }
export type SignInFailure = 'wrong' | 'unreachable'
export type Teammates = { password: string; teammates: { name: string | null; email: string }[] }

const settings = window.accountable
export const isLocalCopy = !settings

// The local copy checks no key, so any text does for it.
const supabase = createClient(
  settings?.supabaseUrl ?? window.location.origin,
  settings?.supabasePublishableKey ?? 'local-copy',
)

let session: Session = { status: 'loading', ended: false }
const watchers = new Set<() => void>()

function become(status: Session['status'], ended = false) {
  if (status === session.status && ended === session.ended) return
  session = { status, ended }
  watchers.forEach((tell) => tell())
}

function watch(tell: () => void) {
  watchers.add(tell)
  return () => void watchers.delete(tell)
}

// Supabase's client reports a lost session in the same way whether someone signed out or it couldn't be renewed. Sign
// out leaves this in the browser's storage, where every tab can tell which it was.
const CHOSE_SIGN_OUT = 'accountable-chose-sign-out'

// Supabase's client reports the stored session when it starts, then each sign-in and sign-out, in any tab.
supabase.auth.onAuthStateChange((_event, current) => {
  if (current) {
    localStorage.removeItem(CHOSE_SIGN_OUT)
    become('signedIn')
  } else {
    const lost = session.status === 'signedIn' && !localStorage.getItem(CHOSE_SIGN_OUT)
    become('signedOut', session.ended || lost)
  }
})

export const useSession = () => useSyncExternalStore(watch, () => session)

/** Signs in, or says why not: the email and password are wrong, or the sign-in service can't be reached. */
export async function signIn(email: string, password: string): Promise<SignInFailure | null> {
  const { error } = await supabase.auth.signInWithPassword({ email, password })
  if (!error) return null
  return error.status && error.status < 500 ? 'wrong' : 'unreachable'
}

/** Signs out every tab of this browser, even offline, and leaves the person's other devices alone. */
export async function signOut() {
  localStorage.setItem(CHOSE_SIGN_OUT, 'yes')
  await supabase.auth.signOut({ scope: 'local' })
}

/**
 * The token to send with a request. Supabase's client renews it first when it's about to run out. It fails when Supabase
 * can't be reached to renew it, because the session may still be good.
 */
export async function accessToken() {
  const { data, error } = await supabase.auth.getSession()
  if (isAuthRetryableFetchError(error)) throw error
  return data.session?.access_token ?? null
}

/** Forgets a session that the API refused, in this browser only. */
export function endSession() {
  become('signedOut', true)
  void supabase.auth.signOut({ scope: 'local' })
}

/** The local copy's made-up teammates and the password they share. */
export const teammates = async (): Promise<Teammates> => (await fetch('/auth/teammates')).json()
