import { act, screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { signIn, signOut, useSession } from './api/session'
import { App } from './App'
import { aDashboard, aDeal, serve, show } from './testTools'

const asksOfTheApi = (asked: { mock: { calls: unknown[][] } }) =>
  asked.mock.calls.map(([path]) => String(path)).filter((path) => path.startsWith('/api'))

test('signed out, any address shows the sign-in screen and asks the API for nothing', async () => {
  await signOut()
  const asked = vi.fn(async () => Response.json([]))
  vi.stubGlobal('fetch', asked)
  show(<App />, '/deals/1')
  expect(await screen.findByRole('button', { name: 'Sign in' })).toBeVisible()
  expect(screen.queryByRole('navigation')).toBeNull()
  expect(asksOfTheApi(asked)).toEqual([])
})

test('signing in opens the page that was asked for', async () => {
  await signOut()
  serve({ 'GET /api/deals/1': aDeal({ name: 'Rooftop solar' }) })
  const user = show(<App />, '/deals/1')
  await user.type(screen.getByLabelText('Email'), 'alex@accountable.example')
  await user.type(screen.getByLabelText('Password'), 'accountable')
  await user.click(screen.getByRole('button', { name: 'Sign in' }))
  expect(await screen.findByRole('heading', { name: 'Rooftop solar' })).toBeVisible()
  expect(screen.queryByRole('button', { name: 'Sign in' })).toBeNull()
})

test.each(['/', '/deals', '/deals/1', '/nowhere'])(
  'signed in, %s has the search box and the user menu',
  async (address) => {
    serve({ 'GET /api/deals/1': aDeal(), 'GET /api/dashboard': aDashboard() })
    show(<App />, address)
    expect(screen.getByRole('combobox', { name: 'Search organizations, contacts and deals' })).toBeVisible()
    expect(await within(screen.getByRole('button', { name: 'User menu' })).findByText('AR')).toBeVisible()
    expect(within(screen.getByRole('navigation', { name: 'Main' })).queryByRole('button')).toBeNull()
  },
)

test('nothing is drawn while the session loads', () => {
  vi.mocked(useSession).mockReturnValue({ status: 'loading', ended: false })
  const asked = vi.fn(async () => Response.json([]))
  vi.stubGlobal('fetch', asked)
  show(<App />, '/deals')
  expect(document.body).toHaveTextContent('')
  expect(asked).not.toHaveBeenCalled()
})

test('signing out empties what was loaded, so the next person sees none of it', async () => {
  serve({ 'GET /api/deals': [aDeal({ name: 'Rooftop solar' })] })
  show(<App />, '/deals')
  expect(await screen.findByText('Rooftop solar')).toBeVisible()
  await act(() => signOut())
  expect(screen.getByRole('button', { name: 'Sign in' })).toBeVisible()

  vi.stubGlobal('fetch', () => new Promise(() => {}))
  await act(() => signIn('morgan@accountable.example', 'accountable'))
  expect(screen.getByText('Loading')).toBeVisible()
  expect(screen.queryByText('Rooftop solar')).toBeNull()
})

test('a page left open overnight moves on to the new day', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date('2026-12-26T22:00:00') })
  serve({ 'GET /api/deals': [aDeal({ expected_close_on: '2026-12-26' })] })
  show(<App />, '/deals')
  await screen.findByText('Rooftop solar')
  expect(screen.queryByText('Late')).toBeNull()
  act(() => vi.advanceTimersByTime(3 * 60 * 60 * 1000))
  expect(screen.getByText('Late')).toBeVisible()
})

test('a dashboard left open overnight loads the figures of the new day', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setInterval', 'clearInterval'], now: new Date('2026-12-31T22:00:00') })
  serve({ 'GET /api/dashboard': aDashboard({ won_revenue: 118_700 }) })
  show(<App />)
  expect(await screen.findByText('$118,700')).toBeVisible()
  serve({ 'GET /api/dashboard': aDashboard({ won_revenue: 4_800 }) })
  act(() => vi.advanceTimersByTime(3 * 60 * 60 * 1000))
  expect(await screen.findByText('$4,800')).toBeVisible()
  expect(screen.getByRole('heading', { name: 'Friday, January 1' })).toBeVisible()
  expect(screen.queryByText('$118,700')).toBeNull()
})
