import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { anActivity, choose, serve, show } from '../testTools'
import { ActivityForm } from './ActivityForm'

const followUp = () => screen.getByLabelText('Follow-up date')
const done = () => screen.queryByRole('checkbox', { name: 'Done' })

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:20') })
})

test('a new activity starts at the current time', async () => {
  const sent = serve({})
  const user = show(<ActivityForm owner={{ deal_id: 6 }} onClose={() => {}} />)
  expect(screen.getByLabelText('When it happened')).toHaveValue('2026-12-26T14:30')
  await choose(user, 'Type', 'Email')
  await user.type(screen.getByLabelText('Description'), 'Sent the quote')
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toEqual({
    method: 'POST',
    path: '/api/activities',
    body: {
      deal_id: 6,
      type: 'email',
      description: 'Sent the quote',
      happened_at: '2026-12-26T19:30:20.000Z',
      follow_up_on: null,
      done: false,
    },
  })
})

test('done is offered only with a follow-up date, and clearing the date clears it', async () => {
  const sent = serve({})
  const activity = anActivity({ id: 8, follow_up_on: '2027-01-04', done: true })
  const user = show(<ActivityForm owner={{ deal_id: 1 }} activity={activity} onClose={() => {}} />)
  expect(done()).toBeChecked()
  await user.clear(followUp())
  expect(done()).toBeNull()
  await user.type(followUp(), '2027-01-05')
  expect(done()).not.toBeChecked()
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toMatchObject({ path: '/api/activities/8', body: { follow_up_on: '2027-01-05', done: false } })
})

test('a description of only spaces is refused', async () => {
  const sent = serve({})
  const user = show(<ActivityForm owner={{ deal_id: 6 }} onClose={() => {}} />)
  await user.type(screen.getByLabelText('Description'), '   ')
  expect(screen.getByLabelText('Description')).toBeInvalid()
  await user.click(screen.getByRole('button', { name: 'Log activity' }))
  expect(sent).toEqual([])
  await user.type(screen.getByLabelText('Description'), 'Sent the quote')
  expect(screen.getByLabelText('Description')).toBeValid()
})

test('a year of more than four digits is refused', () => {
  serve({})
  show(<ActivityForm owner={{ deal_id: 6 }} onClose={() => {}} />)
  fireEvent.change(followUp(), { target: { value: '12026-01-01' } })
  expect(followUp()).toBeInvalid()
})

test('an edit sends only what was changed', async () => {
  const sent = serve({})
  const activity = anActivity({ id: 8, follow_up_on: '2027-01-04' })
  const user = show(<ActivityForm owner={{ deal_id: 1 }} activity={activity} onClose={() => {}} />)
  await user.type(screen.getByLabelText('Description'), ' again')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toEqual({
    method: 'PATCH',
    path: '/api/activities/8',
    body: { description: 'Talked through the quote again' },
  })
})

test('a changed time is sent in UTC', async () => {
  const sent = serve({})
  const user = show(<ActivityForm owner={{ deal_id: 1 }} activity={anActivity()} onClose={() => {}} />)
  expect(screen.getByLabelText('When it happened')).toHaveValue('2026-12-20T10:00')
  await user.clear(screen.getByLabelText('When it happened'))
  await user.type(screen.getByLabelText('When it happened'), '2026-12-21T23:15')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body).toMatchObject({ happened_at: '2026-12-22T04:15:00.000Z' })
})
