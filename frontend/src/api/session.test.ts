import { act, renderHook, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'

type Tab = typeof import('./session')

const HOUR = 3600
const SIGNED_IN = { status: 'signedIn', ended: false }

/** Supabase's sign-in service, as its client sees it. Each test says how it answers a renewal and a sign-out. */
const service = { renew: () => newSession(), signOut: () => new Response(null, { status: 204 }), signOutScopes: [''] }

const newSession = () =>
  Response.json({
    access_token: 'a-token',
    refresh_token: 'a-refresh-token',
    token_type: 'bearer',
    expires_in: HOUR,
    user: { id: 'alex', email: 'alex@accountable.example' },
  })

const refused = () => Response.json({ code: 400, error_code: 'refresh_token_not_found', msg: 'No' }, { status: 400 })

const unreachable = () => {
  throw new TypeError('Failed to fetch')
}

async function answer(input: RequestInfo | URL) {
  const { pathname, searchParams } = new URL(String(input))
  if (pathname === '/auth/v1/logout') {
    service.signOutScopes.push(searchParams.get('scope') ?? '')
    return service.signOut()
  }
  return searchParams.get('grant_type') === 'refresh_token' ? service.renew() : newSession()
}

/** Loads the real session.ts afresh, as each tab of a browser does. The tabs share the browser's storage. */
async function openTab() {
  vi.resetModules()
  const tab = await vi.importActual<Tab>('./session')
  const { result } = renderHook(() => tab.useSession())
  await waitFor(() => expect(result.current.status).not.toBe('loading'))
  return { ...tab, session: () => result.current }
}

async function openSignedInTab() {
  const tab = await openTab()
  await act(() => tab.signIn('alex@accountable.example', 'accountable'))
  expect(tab.session()).toEqual(SIGNED_IN)
  return tab
}

const letTimePass = (seconds: number) => act(() => vi.advanceTimersByTimeAsync(seconds * 1000))

beforeEach(() => {
  Object.assign(service, { renew: newSession, signOut: () => new Response(null, { status: 204 }), signOutScopes: [] })
  vi.stubGlobal('fetch', answer)
  // Supabase's client warns that a page has two of it, which stand for two tabs here.
  vi.spyOn(console, 'warn').mockReturnValue()
})

afterEach(() => localStorage.clear())

test('while the sign-in service is down, a token that ran out is an error and the session is kept', async () => {
  const tab = await openSignedInTab()
  vi.useFakeTimers()
  service.renew = unreachable
  await letTimePass(2 * HOUR)

  const token = tab.accessToken().catch(() => 'failed')
  await letTimePass(60)
  expect(await token).toBe('failed')
  expect(tab.session()).toEqual(SIGNED_IN)

  service.renew = newSession
  await letTimePass(120)
  expect(await tab.accessToken()).toBe('a-token')
})

test('Sign out leaves the sessions on other devices alone', async () => {
  const tab = await openSignedInTab()
  await act(() => tab.signOut())
  expect(service.signOutScopes).toEqual(['local'])
})

test("Sign out works when the sign-in service can't be reached", async () => {
  const tab = await openSignedInTab()
  service.signOut = unreachable
  await act(() => tab.signOut())
  expect(tab.session()).toEqual({ status: 'signedOut', ended: false })
  expect((await openTab()).session().status).toBe('signedOut')
})

test('a session that the sign-in service refuses to renew has ended, even after an earlier Sign out', async () => {
  const tab = await openSignedInTab()
  await act(() => tab.signOut())
  await act(() => tab.signIn('alex@accountable.example', 'accountable'))
  vi.useFakeTimers()
  service.renew = refused
  await letTimePass(2 * HOUR)
  await act(() => tab.accessToken())
  expect(tab.session()).toEqual({ status: 'signedOut', ended: true })
})

test("Sign out in one tab signs out the others, which don't say that the session ended", async () => {
  const tab = await openSignedInTab()
  const otherTab = await openTab()
  expect(otherTab.session()).toEqual(SIGNED_IN)
  await act(() => tab.signOut())
  await waitFor(() => expect(otherTab.session()).toEqual({ status: 'signedOut', ended: false }))
})
