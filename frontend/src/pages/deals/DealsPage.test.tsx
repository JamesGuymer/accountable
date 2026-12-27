import { screen, waitFor, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from '../../App'
import { aDeal, serve, show } from '../../testTools'

const DEALS = [
  aDeal({ id: 1, name: 'Boiler service', value: 4_800, stage: 'won', probability: 100, closed_on: '2026-11-02' }),
  aDeal({
    id: 2,
    name: 'Stage lighting',
    value: 48_000,
    stage: 'negotiation',
    probability: 75,
    expected_close_on: '2026-12-20',
    organization_id: 4,
    organization_name: 'Ashby Theatre',
    contact_id: 8,
    contact_name: 'Imogen Vance',
  }),
  aDeal({ id: 3, name: 'Solar canopy' }),
]

const column = (place: number) =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[place].textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

test('deals are listed by close date, latest first, with blanks last and late ones marked', async () => {
  serve({ 'GET /api/deals': DEALS })
  show(<App />, '/deals')
  await screen.findByText('Stage lighting')
  expect(column(0)).toEqual(['Stage lighting', 'Boiler service', 'Solar canopy'])
  expect(column(6)).toEqual(['LateDec 20, 2026', 'Nov 2, 2026', ''])
  expect(screen.getByRole('link', { name: 'Ashby Theatre' })).toHaveAttribute('href', '/organizations/4')
  expect(screen.getByRole('link', { name: 'Imogen Vance' })).toHaveAttribute('href', '/contacts/8')
})

test('stages sort in pipeline order', async () => {
  serve({ 'GET /api/deals': DEALS })
  const user = show(<App />, '/deals')
  await user.click(await screen.findByRole('button', { name: 'Stage' }))
  expect(column(3)).toEqual(['New', 'Negotiation', 'Won'])
})

test.each([
  ['$48,000', 'Stage lighting'],
  ['late', 'Stage lighting'],
  ['nov 2', 'Boiler service'],
  ['10%', 'Solar canopy'],
])('the search finds %s as the table shows it', async (text, name) => {
  serve({ 'GET /api/deals': DEALS.map((deal) => ({ ...deal, probability: deal.id === 1 ? 99 : deal.probability })) })
  const user = show(<App />, '/deals')
  await user.type(await screen.findByRole('searchbox'), text)
  expect(column(0)).toEqual([name])
})

test('a deal can be edited and deleted from its row', async () => {
  const sent = serve({ 'GET /api/deals': DEALS, 'DELETE /api/deals/3': new Response(null, { status: 204 }) })
  const user = show(<App />, '/deals')
  await user.click(await screen.findByRole('button', { name: 'Edit Solar canopy' }))
  expect(screen.getByLabelText('Name')).toHaveValue('Solar canopy')
  await user.click(screen.getByRole('button', { name: 'Cancel' }))
  await user.click(screen.getByRole('button', { name: 'Delete Solar canopy' }))
  await user.click(screen.getByRole('button', { name: 'Delete' }))
  await waitFor(() => expect(screen.queryByRole('alertdialog')).toBeNull())
  expect(sent).toMatchObject([{ method: 'DELETE', path: '/api/deals/3' }])
})
