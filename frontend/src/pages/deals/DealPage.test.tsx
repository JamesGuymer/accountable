import { screen, within } from '@testing-library/react'
import { beforeEach, expect, test, vi } from 'vitest'
import { App } from '../../App'
import { aDeal, aStageChange, serve, show } from '../../testTools'

const DEAL = aDeal({
  id: 3,
  name: 'Stage lighting',
  value: 48_000,
  stage: 'proposal',
  probability: 60,
  expected_close_on: '2026-12-20',
  organization_id: 4,
  organization_name: 'Ashby Theatre',
  contact_id: 8,
  contact_name: 'Imogen Vance',
  stage_change_count: 1,
})
const ANSWERS = {
  'GET /api/deals/3': DEAL,
  'GET /api/deals/3/timeline': [aStageChange({ from_stage: 'new', to_stage: 'proposal' })],
  'GET /api/deals': [DEAL],
}

const detail = (term: string) => screen.getByText(term, { selector: 'dt' }).nextElementSibling

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-26T14:30:00') })
})

test('the page shows its details, organization, main contact and timeline', async () => {
  serve(ANSWERS)
  show(<App />, '/deals/3')
  expect(await screen.findByRole('heading', { name: 'Stage lighting' })).toBeVisible()
  expect(detail('Value')).toHaveTextContent('$48,000')
  expect(detail('Probability of close')).toHaveTextContent('60%')
  expect(detail('Close date')).toHaveTextContent('Dec 20, 2026')
  expect(screen.getByText('Late')).toBeVisible()
  expect(screen.getByRole('link', { name: 'Ashby Theatre' })).toHaveAttribute('href', '/organizations/4')
  expect(screen.getByRole('link', { name: 'Imogen Vance' })).toHaveAttribute('href', '/contacts/8')
  expect(await screen.findByText('Moved from New to Proposal')).toBeVisible()
})

test('a deal with nothing optional set says so', async () => {
  serve({ 'GET /api/deals/3': aDeal({ id: 3 }) })
  show(<App />, '/deals/3')
  await screen.findByRole('heading', { name: 'Rooftop solar' })
  for (const term of ['Close date', 'Organization', 'Main contact']) expect(detail(term)).toHaveTextContent('Not set')
  expect(screen.queryByText('Late')).toBeNull()
})

test('Edit opens the form', async () => {
  serve(ANSWERS)
  const user = show(<App />, '/deals/3')
  await user.click(await screen.findByRole('button', { name: 'Edit' }))
  expect(within(screen.getByRole('dialog')).getByLabelText('Value (US dollars)')).toHaveValue(48_000)
})

test('deleting the deal says what goes with it and leads back to the table', async () => {
  serve({ ...ANSWERS, 'DELETE /api/deals/3': new Response(null, { status: 204 }) })
  const user = show(<App />, '/deals/3')
  await user.click(await screen.findByRole('button', { name: 'Delete' }))
  const dialog = screen.getByRole('alertdialog', { name: 'Delete Stage lighting?' })
  expect(dialog).toHaveTextContent(
    'Its 1 stage change will be deleted too. Its organization and main contact will stay.',
  )
  await user.click(within(dialog).getByRole('button', { name: 'Delete' }))
  expect(await screen.findByRole('heading', { name: 'Deals' })).toBeVisible()
})
