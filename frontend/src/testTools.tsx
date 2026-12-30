import { QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import userEvent, { type UserEvent } from '@testing-library/user-event'
import type { ReactNode } from 'react'
import { MemoryRouter } from 'react-router'
import { vi } from 'vitest'
import { createQueryClient } from './api/queryClient'
import type { ContactRow, Dashboard, DealRow, OrganizationRow, TimelineEntry } from './api/types'

/** Records for the unit tests: give only the fields that matter. */
export const aDeal = (fields: Partial<DealRow> = {}): DealRow => ({
  id: 1,
  name: 'Rooftop solar',
  organization_id: null,
  organization_name: null,
  contact_id: null,
  contact_name: null,
  stage: 'new',
  value: 1000,
  probability: 10,
  expected_close_on: null,
  closed_on: null,
  position: 0,
  activity_count: 0,
  stage_change_count: 0,
  added_by_name: null,
  changed_by_name: null,
  ...fields,
})

export const aContact = (fields: Partial<ContactRow> = {}): ContactRow => ({
  id: 1,
  name: 'Dale Okafor',
  email: null,
  phone: null,
  job_title: null,
  status: 'lead',
  organization_id: null,
  organization_name: null,
  deal_count: 0,
  activity_count: 0,
  added_by_name: null,
  changed_by_name: null,
  ...fields,
})

export const anOrganization = (fields: Partial<OrganizationRow> = {}): OrganizationRow => ({
  id: 1,
  name: 'Northwind Foods',
  website: null,
  industry: null,
  notes: null,
  contact_count: 0,
  deal_count: 0,
  open_deal_count: 0,
  added_by_name: null,
  changed_by_name: null,
  ...fields,
})

export const anActivity = (fields: Partial<TimelineEntry> = {}): TimelineEntry => ({
  kind: 'activity',
  id: 1,
  moment: '2026-12-20T15:00:00Z',
  type: 'call',
  description: 'Talked through the quote',
  follow_up_on: null,
  done: false,
  from_stage: null,
  to_stage: null,
  contact: null,
  deal: { id: 1, name: 'Rooftop solar' },
  added_by_name: null,
  changed_by_name: null,
  ...fields,
})

export const aStageChange = (fields: Partial<TimelineEntry> = {}) =>
  anActivity({
    kind: 'stage_change',
    type: null,
    description: null,
    done: null,
    from_stage: 'proposal',
    to_stage: 'negotiation',
    ...fields,
  })

/** The dashboard of a database with nothing in it, apart from the headline figures given. */
export const aDashboard = (headline: Partial<Dashboard['headline']> = {}): Dashboard => ({
  headline: { won_revenue: 0, won_deals: 0, open_value: 0, expected_revenue: 0, ...headline },
  months: [],
  pipeline: [],
  funnel: [{ stage: 'new', value: 0, moved_on: null }],
  follow_ups: [],
  recent: [],
})

type Sent = { method: string; path: string; body: unknown }

const ALEX = { name: 'Alex Rivera', email: 'alex@accountable.example' }

/**
 * Stands in for the API: answers by method and path, and keeps what was sent. A status over 399 is a failure. The
 * signed-in person is Alex Rivera, unless an answer for `/api/me` says otherwise.
 */
export function serve(given: Record<string, unknown>) {
  const answers: Record<string, unknown> = { 'GET /api/me': ALEX, ...given }
  const sent: Sent[] = []
  vi.stubGlobal('fetch', async (path: string, options: RequestInit = {}) => {
    const method = options.method ?? 'GET'
    if (method !== 'GET') sent.push({ method, path, body: options.body ? JSON.parse(String(options.body)) : null })
    const answer = answers[method + ' ' + path] ?? []
    return answer instanceof Response ? answer.clone() : Response.json(answer)
  })
  return sent
}

/** The app's own client, without the wait between the tries of a failed load, which no test needs to sit through. */
function createTestClient() {
  const client = createQueryClient()
  const { queries } = client.getDefaultOptions()
  client.setDefaultOptions({ ...client.getDefaultOptions(), queries: { ...queries, retryDelay: 0 } })
  return client
}

/** Shows a component as the app would, with its data and routes. */
export function show(ui: ReactNode, path = '/') {
  render(
    <QueryClientProvider client={createTestClient()}>
      <MemoryRouter initialEntries={[path]}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  )
  return userEvent.setup()
}

export async function choose(user: UserEvent, field: string, option: string) {
  await user.click(screen.getByRole('combobox', { name: field }))
  await user.click(screen.getByRole('option', { name: option }))
}
