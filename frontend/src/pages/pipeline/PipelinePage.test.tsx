import { screen, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from '../../App'
import { aDeal, serve, show } from '../../testTools'

const DEALS = [
  aDeal({
    id: 1,
    name: 'Stage lighting',
    organization_name: 'Ashby Theatre',
    value: 48_000,
    expected_close_on: '2026-12-20',
  }),
  aDeal({ id: 2, name: 'Solar canopy', value: 2_000, position: 1, expected_close_on: '2027-01-12' }),
  aDeal({ id: 3, name: 'Boiler service', value: 6_000, stage: 'won', probability: 100, closed_on: '2026-12-01' }),
  aDeal({ id: 4, name: 'Old audit', value: 9_000, stage: 'won', probability: 100, closed_on: '2026-11-01' }),
]

const column = (name: string) => screen.findByRole('region', { name })
const cards = (column: HTMLElement) =>
  within(column)
    .queryAllByRole('heading', { level: 3 })
    .map((heading) => heading.textContent)

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

test('each open column shows its cards, number of deals, value and expected revenue', async () => {
  serve({ 'GET /api/deals': DEALS })
  show(<App />, '/pipeline')
  const added = await column('New')
  expect(cards(added)).toEqual(['Stage lighting', 'Solar canopy'])
  expect(within(added).getByText('$50,000')).toBeVisible()
  expect(within(added).getByText(/2 deals/)).toHaveTextContent('$5,000 expected')
  expect(within(await column('Proposal')).getByText('No deals')).toBeVisible()
})

test('Won shows only the deals closed in the last 30 days', async () => {
  serve({ 'GET /api/deals': DEALS })
  show(<App />, '/pipeline')
  const won = await column('Won')
  expect(cards(won)).toEqual(['Boiler service'])
  expect(within(won).getByText(/1 deal/)).toHaveTextContent('Last 30 days')
})

test('a card shows its organization, value and close date, and is marked when late', async () => {
  serve({ 'GET /api/deals': DEALS })
  show(<App />, '/pipeline')
  const late = await screen.findByRole('group', { name: 'Stage lighting, Ashby Theatre' })
  expect(late).toHaveTextContent('$48,000')
  expect(late).toHaveTextContent('LateDec 20')
  expect(within(late).getByRole('link')).toHaveAttribute('href', '/deals/1')
  expect(screen.getByRole('group', { name: 'Solar canopy' })).not.toHaveTextContent('Late')
})

test('the top of the board adds up the open deals', async () => {
  serve({ 'GET /api/deals': DEALS })
  show(<App />, '/pipeline')
  const total = async (name: string) => (await screen.findByText(name, { selector: 'dt' })).nextElementSibling
  expect(await total('Open pipeline')).toHaveTextContent('$50,000')
  expect(await total('Expected revenue')).toHaveTextContent('$5,000')
})

test('the button on a column opens the deal form at that stage', async () => {
  serve({ 'GET /api/deals': DEALS })
  const user = show(<App />, '/pipeline')
  await user.click(await screen.findByRole('button', { name: 'Add a deal in Negotiation' }))
  expect(screen.getByRole('combobox', { name: 'Stage' })).toHaveTextContent('Negotiation')
  expect(screen.getByLabelText('Probability of close (%)')).toHaveValue(75)
})
