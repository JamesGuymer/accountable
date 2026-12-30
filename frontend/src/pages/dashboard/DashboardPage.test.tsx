import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import type { FollowUp } from '../../api/types'
import { App } from '../../App'
import { aDashboard, anActivity, aStageChange, serve, show } from '../../testTools'

const aFollowUp = (fields: Partial<FollowUp>): FollowUp => ({
  id: 1,
  type: 'call',
  description: 'Send the quote',
  follow_up_on: '2026-12-26',
  contact: { id: 8, name: 'Imogen Vance' },
  deal: null,
  organization_name: null,
  ...fields,
})

const section = async (name: string) => within(await screen.findByRole('region', { name }))

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

test('follow-ups say when they are due, and link to their contact or deal', async () => {
  serve({
    'GET /api/dashboard': {
      ...aDashboard(),
      follow_ups: [
        aFollowUp({
          id: 1,
          follow_up_on: '2026-12-23',
          deal: { id: 3, name: 'Stage lighting' },
          contact: null,
          organization_name: 'Ashby Theatre',
        }),
        aFollowUp({ id: 2 }),
        aFollowUp({ id: 3, follow_up_on: '2026-12-30' }),
      ],
    },
  })
  show(<App />)
  const [overdue, dueToday, later] = (await section('Follow-ups')).getAllByRole('listitem')
  expect(overdue).toHaveTextContent('3 days overdue')
  expect(overdue).toHaveTextContent('Stage lighting, Ashby Theatre')
  expect(within(overdue).getByRole('link')).toHaveAttribute('href', '/deals/3')
  expect(dueToday).toHaveTextContent('Today')
  expect(within(dueToday).getByRole('link', { name: 'Imogen Vance' })).toHaveAttribute('href', '/contacts/8')
  expect(later).toHaveTextContent('30Dec')
  expect(later).not.toHaveTextContent('Today')
})

test('a follow-up is marked done from the dashboard', async () => {
  const sent = serve({ 'GET /api/dashboard': { ...aDashboard(), follow_ups: [aFollowUp({ id: 7 })] } })
  const user = show(<App />)
  await user.click(await screen.findByRole('button', { name: 'Mark done' }))
  await waitFor(() => expect(sent).toEqual([{ method: 'PATCH', path: '/api/activities/7', body: { done: true } }]))
})

test('recent activity is grouped by day and mixes activities with stage changes', async () => {
  serve({
    'GET /api/dashboard': {
      ...aDashboard(),
      recent: [
        anActivity({ id: 1, moment: '2026-12-26T19:15:00Z' }),
        aStageChange({ id: 2, moment: '2026-12-26T15:00:00Z' }),
        anActivity({ id: 3, moment: '2026-12-24T15:00:00Z', deal: null, contact: { id: 8, name: 'Imogen Vance' } }),
      ],
    },
  })
  show(<App />)
  const recent = await section('Recent activity')
  const [today, earlier] = recent.getAllByRole('list')
  const [call, change] = within(today).getAllByRole('listitem')
  expect(call).toHaveTextContent('Talked through the quoteRooftop solarCall, 2:15 PM')
  expect(change).toHaveTextContent('Moved from Proposal to NegotiationRooftop solarStage change, 10:00 AM')
  expect(within(earlier).getByRole('link', { name: 'Imogen Vance' })).toHaveAttribute('href', '/contacts/8')
})

test('each open stage shows its deals, total value and expected revenue', async () => {
  serve({
    'GET /api/dashboard': {
      ...aDashboard(),
      pipeline: [
        { stage: 'new', deals: 1, value: 48_000, expected_revenue: 4_800 },
        { stage: 'proposal', deals: 2, value: 10_000, expected_revenue: 5_000 },
      ],
    },
  })
  show(<App />)
  const [first, second] = (await section('Open pipeline by stage')).getAllByRole('listitem')
  expect(first).toHaveTextContent('New1 deal$4,800$48,000')
  expect(second).toHaveTextContent('Proposal2 deals$5,000$10,000')
})

test('a dashboard with nothing in it offers a way to add something', async () => {
  serve({ 'GET /api/dashboard': aDashboard() })
  show(<App />)
  expect(await screen.findByText('No follow-ups to do')).toBeVisible()
  expect(screen.getByText('No activity yet')).toBeVisible()
  expect(screen.getByText('No deals with a value yet')).toBeVisible()
})

test('recent activity shows who added an activity after its time, and nobody for a stage change', async () => {
  serve({
    'GET /api/dashboard': {
      ...aDashboard(),
      recent: [
        anActivity({ id: 1, moment: '2026-12-26T19:15:00Z', added_by_name: 'casey@accountable.example' }),
        anActivity({ id: 2, moment: '2026-12-26T18:00:00Z', added_by_name: null }),
        aStageChange({ id: 3, moment: '2026-12-26T15:00:00Z' }),
      ],
    },
  })
  show(<App />)
  const [byCasey, sample, change] = (await section('Recent activity')).getAllByRole('listitem')
  expect(byCasey).toHaveTextContent('Call, 2:15 PM, casey@accountable.example')
  expect(sample).toHaveTextContent('Call, 1:00 PM, Sample data')
  expect(change).toHaveTextContent(/Stage change, 10:00 AM$/)
})
