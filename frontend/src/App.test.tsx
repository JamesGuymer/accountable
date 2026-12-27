import { act, screen } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import { App } from './App'
import { aDashboard, aDeal, serve, show } from './testTools'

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
