import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import type { TimelineEntry } from '../api/types'
import { anActivity, aStageChange, serve, show } from '../testTools'
import { Timeline } from './Timeline'

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

function showTimeline(entries: TimelineEntry[], kind: 'contacts' | 'deals' = 'deals') {
  const sent = serve({ [`GET /api/${kind}/1/timeline`]: entries })
  return { sent, user: show(<Timeline kind={kind} id={1} />) }
}

test('a stage change says what moved, and has no Edit or Delete', async () => {
  showTimeline([aStageChange()])
  const entry = (await screen.findByText('Moved from Proposal to Negotiation')).closest('li')!
  expect(within(entry).queryByRole('button')).toBeNull()
})

test('an activity can be marked done, and not done again', async () => {
  const { sent, user } = showTimeline([
    anActivity({ id: 3, description: 'Send plans', follow_up_on: '2026-12-23' }),
    anActivity({ id: 4, description: 'Book survey', follow_up_on: '2026-12-24', done: true }),
  ])
  const open = (await screen.findByText('Send plans')).closest('li')!
  const closed = screen.getByText('Book survey').closest('li')!
  expect(open).toHaveTextContent('3 days overdue')
  expect(closed).not.toHaveTextContent('overdue')
  await user.click(within(open).getByRole('button', { name: 'Mark done' }))
  await user.click(within(closed).getByRole('button', { name: 'Mark not done' }))
  await waitFor(() => expect(sent).toHaveLength(2))
  expect(sent.map(({ path, body }) => [path, body])).toEqual([
    ['/api/activities/3', { done: true }],
    ['/api/activities/4', { done: false }],
  ])
})

test('an activity without a follow-up date has nothing to mark done', async () => {
  showTimeline([anActivity()])
  const entry = (await screen.findByText('Talked through the quote')).closest('li')!
  expect(
    within(entry)
      .getAllByRole('button')
      .map((button) => button.getAttribute('aria-label')),
  ).toEqual(['Edit', 'Delete'])
})

test("a contact's timeline labels what belongs to a deal", async () => {
  showTimeline(
    [
      aStageChange({ deal: { id: 9, name: 'Heat pump install' } }),
      anActivity({ description: 'Prefers mornings', contact: { id: 1, name: 'Dale Okafor' }, deal: null }),
    ],
    'contacts',
  )
  const moved = (await screen.findByText('Moved from Proposal to Negotiation')).closest('li')!
  expect(within(moved).getByRole('link', { name: 'Heat pump install' })).toHaveAttribute('href', '/deals/9')
  expect(within(screen.getByText('Prefers mornings').closest('li')!).queryByRole('link')).toBeNull()
})

test('an empty timeline says so and offers Log activity', async () => {
  const { user } = showTimeline([])
  expect(await screen.findByText('No activity yet')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(screen.getByRole('dialog', { name: 'Log activity' })).toBeVisible()
})

test('an activity shows who added it after its date, and a stage change shows nobody', async () => {
  showTimeline([
    anActivity({ id: 3, description: 'Send plans', added_by_name: 'Morgan Ellis' }),
    anActivity({ id: 4, description: 'Book survey', added_by_name: null }),
    aStageChange({ id: 5 }),
  ])
  const byMorgan = (await screen.findByText('Send plans')).closest('li')!
  expect(byMorgan).toHaveTextContent(/Dec 20, 2026, 10:00 AM\s*Morgan Ellis/)
  expect(screen.getByText('Book survey').closest('li')).toHaveTextContent(/Dec 20, 2026, 10:00 AM\s*Sample data/)
  const change = screen.getByText('Moved from Proposal to Negotiation').closest('li')!
  expect(change).not.toHaveTextContent(/Sample data|Morgan Ellis/)
})
