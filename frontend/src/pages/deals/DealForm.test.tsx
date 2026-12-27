import { screen, waitFor } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { aContact, aDeal, anOrganization, choose, serve, show } from '../../testTools'
import { DealForm } from './DealForm'

const LISTS = {
  'GET /api/organizations': [
    anOrganization({ id: 4, name: 'Ashby Theatre' }),
    anOrganization({ id: 5, name: 'Zenith' }),
  ],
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

test('an edit sends only what was changed', async () => {
  const sent = serve(LISTS)
  const user = show(
    <DealForm deal={aDeal({ id: 3, stage: 'proposal', probability: 60, contact_id: 8 })} onClose={() => {}} />,
  )
  await user.type(screen.getByLabelText('Name'), ' and storage')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0]).toEqual({ method: 'PATCH', path: '/api/deals/3', body: { name: 'Rooftop solar and storage' } })
})

test('a new stage is sent with the probability and closing date shown, even if they are the old ones', async () => {
  const sent = serve(LISTS)
  const deal = aDeal({ id: 3, stage: 'won', probability: 100, closed_on: '2026-10-05' })
  const user = show(<DealForm deal={deal} onClose={() => {}} />)
  await choose(user, 'Stage', 'Lost')
  await user.clear(screen.getByLabelText('Closing date'))
  await user.type(screen.getByLabelText('Closing date'), '2026-10-05')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body).toEqual({ stage: 'lost', probability: 0, closed_on: '2026-10-05' })
})

test('a probability set by hand is sent with a new stage, even if it is the old one', async () => {
  const sent = serve(LISTS)
  const user = show(<DealForm deal={aDeal({ id: 3, stage: 'proposal', probability: 60 })} onClose={() => {}} />)
  await choose(user, 'Stage', 'Negotiation')
  await user.clear(probability())
  await user.type(probability(), '60')
  await user.click(screen.getByRole('button', { name: 'Save' }))
  await waitFor(() => expect(sent).toHaveLength(1))
  expect(sent[0].body).toMatchObject({ stage: 'negotiation', probability: 60 })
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

const TWO_CONTACTS = {
  ...LISTS,
  'GET /api/contacts': [
    aContact({ id: 8, name: 'Imogen Vance', organization_id: 4 }),
    aContact({ id: 9, name: 'Theo Blackwood', organization_id: 5 }),
  ],
}
const organization = () => screen.getByRole('combobox', { name: 'Organization' })

test("correcting the contact changes the organization that was filled in to the new contact's", async () => {
  serve(TWO_CONTACTS)
  const user = show(<DealForm onClose={() => {}} />)
  await choose(user, 'Main contact', 'Imogen Vance')
  expect(organization()).toHaveTextContent('Ashby Theatre')
  await choose(user, 'Main contact', 'Theo Blackwood')
  expect(organization()).toHaveTextContent('Zenith')
  await choose(user, 'Main contact', 'No contact')
  expect(organization()).toHaveTextContent('No organization')
})

test("a deal added from a contact's page follows a change of contact too", async () => {
  serve(TWO_CONTACTS)
  const user = show(<DealForm start={{ contact_id: 8, organization_id: 4 }} onClose={() => {}} />)
  await choose(user, 'Main contact', 'Theo Blackwood')
  expect(organization()).toHaveTextContent('Zenith')
})

test('an organization chosen after the contact stays when the contact changes', async () => {
  serve(TWO_CONTACTS)
  const user = show(<DealForm onClose={() => {}} />)
  await choose(user, 'Main contact', 'Theo Blackwood')
  await choose(user, 'Organization', 'Ashby Theatre')
  await choose(user, 'Main contact', 'No contact')
  await choose(user, 'Main contact', 'Theo Blackwood')
  expect(organization()).toHaveTextContent('Ashby Theatre')
})

test('a saved deal keeps its organization when its contact changes', async () => {
  serve(TWO_CONTACTS)
  const user = show(<DealForm deal={aDeal({ id: 3, contact_id: 8, organization_id: 4 })} onClose={() => {}} />)
  await choose(user, 'Main contact', 'Theo Blackwood')
  expect(organization()).toHaveTextContent('Ashby Theatre')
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
