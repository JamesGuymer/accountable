import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { aContact, aDeal, anOrganization, choose, serve, show } from '../../testTools'
import { DealForm } from './DealForm'

const LISTS = {
  'GET /api/organizations': [anOrganization({ id: 4, name: 'Ashby Theatre' }), anOrganization({ id: 5, name: 'Zenith' })],
  'GET /api/contacts': [aContact({ id: 8, name: 'Imogen Vance', organization_id: 4 })],
}
const stage = () => screen.getByRole('combobox', { name: 'Stage' })
const probability = () => screen.getByLabelText('Probability of close (%)')

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

test('a new deal starts at New and 10%', () => {
  serve(LISTS)
  show(<DealForm onClose={() => {}} />)
  expect(stage()).toHaveTextContent('New')
  expect(probability()).toHaveValue(10)
})

test('choosing a stage sets the probability, and Won and Lost lock it', async () => {
  serve(LISTS)
  const user = show(<DealForm onClose={() => {}} />)
  for (const [name, value, locked] of [
    ['Negotiation', 75, false],
    ['Won', 100, true],
    ['Lost', 0, true],
    ['Proposal', 50, false],
  ] as const) {
    await choose(user, 'Stage', name)
    expect(probability()).toHaveValue(value)
    expect((probability() as HTMLInputElement).disabled).toBe(locked)
  }
})

test('a probability set by hand comes back when its stage is chosen again', async () => {
  serve(LISTS)
  const user = show(<DealForm deal={aDeal({ id: 3, stage: 'proposal', probability: 60 })} onClose={() => {}} />)
  await choose(user, 'Stage', 'Negotiation')
  expect(probability()).toHaveValue(75)
  await choose(user, 'Stage', 'Proposal')
  expect(probability()).toHaveValue(60)
})

test('the close date is the expected one while open, and the closing one once closed', async () => {
  const sent = serve(LISTS)
  const user = show(<DealForm deal={aDeal({ id: 3, expected_close_on: '2027-01-12' })} onClose={() => {}} />)
  expect(screen.getByLabelText('Expected close date')).toHaveValue('2027-01-12')
  await choose(user, 'Stage', 'Won')
  const closing = screen.getByLabelText('Closing date')
  expect(closing).toHaveValue('2026-12-26')
  expect(closing).toHaveAttribute('max', '2026-12-26')
  expect(closing).toBeRequired()
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body).toMatchObject({ stage: 'won', probability: 100, closed_on: '2026-12-26' })
  expect(sent[0].body).not.toHaveProperty('expected_close_on')
})

test('moving between Won and Lost sets the closing date to today, and going back restores it', async () => {
  serve(LISTS)
  const deal = aDeal({ id: 3, stage: 'won', probability: 100, closed_on: '2026-10-05' })
  const user = show(<DealForm deal={deal} onClose={() => {}} />)
  const closing = () => screen.getByLabelText('Closing date')
  expect(closing()).toHaveValue('2026-10-05')
  await choose(user, 'Stage', 'Lost')
  expect(closing()).toHaveValue('2026-12-26')
  await choose(user, 'Stage', 'Won')
  expect(closing()).toHaveValue('2026-10-05')
})

test("choosing a contact fills an empty organization with the contact's", async () => {
  serve(LISTS)
  const user = show(<DealForm onClose={() => {}} />)
  await waitFor(() => expect(screen.queryByText('Loading')).toBeNull())
  await choose(user, 'Main contact', 'Imogen Vance')
  expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveTextContent('Ashby Theatre')
})

test('choosing a contact leaves an organization that was already chosen', async () => {
  serve(LISTS)
  const user = show(<DealForm onClose={() => {}} />)
  await choose(user, 'Organization', 'Zenith')
  await choose(user, 'Main contact', 'Imogen Vance')
  expect(screen.getByRole('combobox', { name: 'Organization' })).toHaveTextContent('Zenith')
})

test('a failed save keeps what was typed and says why', async () => {
  const refusal = Response.json({ detail: 'A linked record no longer exists.' }, { status: 422 })
  serve({ ...LISTS, 'POST /api/deals': refusal })
  const onClose = vi.fn()
  const user = show(<DealForm onClose={onClose} />)
  await user.type(screen.getByLabelText('Name'), 'Energy audit')
  await user.type(screen.getByLabelText('Value (US dollars)'), '4800')
  await user.click(screen.getByRole('button', { name: 'Add deal' }))
  expect(await screen.findByRole('alert')).toHaveTextContent('A linked record no longer exists.')
  expect(screen.getByLabelText('Name')).toHaveValue('Energy audit')
  expect(screen.getByLabelText('Value (US dollars)')).toHaveValue(4800)
  expect(onClose).not.toHaveBeenCalled()
})
