import { screen, waitFor } from '@testing-library/react'
import { expect, test } from 'vitest'
import { App } from '../App'
import { aDeal, anActivity, serve, show } from '../testTools'

const DEAL = {
  'GET /api/deals/1': aDeal(),
  'GET /api/deals/1/timeline': [anActivity({ id: 5, follow_up_on: '2026-12-24' })],
}
const REFUSED = Response.json({ detail: 'This activity no longer exists.' }, { status: 404 })

test("a change that couldn't be saved is reported until it is dismissed", async () => {
  serve({ ...DEAL, 'PATCH /api/activities/5': REFUSED })
  const user = show(<App />, '/deals/1')
  await user.click(await screen.findByRole('button', { name: 'Mark done' }))
  const notice = await screen.findByRole('alert')
  expect(notice).toHaveTextContent("That change couldn't be saved, so you're seeing the last saved data.")
  expect(notice).toHaveTextContent('This activity no longer exists.')
  await user.click(screen.getByRole('button', { name: 'Dismiss' }))
  expect(screen.queryByRole('alert')).toBeNull()
})

test('the next change clears the notice', async () => {
  serve({ ...DEAL, 'PATCH /api/activities/5': REFUSED })
  const user = show(<App />, '/deals/1')
  await user.click(await screen.findByRole('button', { name: 'Mark done' }))
  await screen.findByRole('alert')
  serve(DEAL)
  await user.click(screen.getByRole('button', { name: 'Mark done' }))
  await waitFor(() => expect(screen.queryByRole('alert')).toBeNull())
})

test("a dialog's own failure isn't reported twice", async () => {
  serve({ 'GET /api/deals/1': aDeal(), 'PATCH /api/deals/1': REFUSED })
  const user = show(<App />, '/deals/1')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  await user.type(screen.getByLabelText('Name'), ' and storage')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await screen.findByRole('alert')
  expect(screen.getAllByRole('alert', { hidden: true })).toHaveLength(1)
})
