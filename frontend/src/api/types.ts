/** What the API returns. The names match backend/crm/schemas.py. */
export type Stage = 'new' | 'qualified' | 'proposal' | 'negotiation' | 'won' | 'lost'
export type Status = 'lead' | 'qualified' | 'customer'
export type ActivityType = 'note' | 'call' | 'email'

export type OrganizationRow = {
  id: number
  name: string
  website: string | null
  industry: string | null
  notes: string | null
  contact_count: number
  deal_count: number
  open_deal_count: number
}

export type ContactRow = {
  id: number
  name: string
  email: string | null
  phone: string | null
  job_title: string | null
  status: Status
  organization_id: number | null
  organization_name: string | null
  deal_count: number
  activity_count: number
}

export type DealRow = {
  id: number
  name: string
  organization_id: number | null
  organization_name: string | null
  contact_id: number | null
  contact_name: string | null
  stage: Stage
  value: number
  probability: number
  expected_close_on: string | null
  closed_on: string | null
  position: number
  activity_count: number
  stage_change_count: number
}

export type OrganizationDetail = OrganizationRow & { contacts: ContactRow[]; deals: DealRow[] }
export type ContactDetail = ContactRow & { deals: DealRow[] }

export type Linked = { id: number; name: string }

export type TimelineEntry = {
  kind: 'activity' | 'stage_change'
  id: number
  moment: string
  type: ActivityType | null
  description: string | null
  follow_up_on: string | null
  done: boolean | null
  from_stage: Stage | null
  to_stage: Stage | null
  contact: Linked | null
  deal: Linked | null
}

export type FollowUp = {
  id: number
  type: ActivityType
  description: string
  follow_up_on: string
  contact: Linked | null
  deal: Linked | null
  organization_name: string | null
}

export type Dashboard = {
  headline: { won_revenue: number; won_deals: number; open_value: number; expected_revenue: number }
  months: { month: string; revenue: number; deals: number }[]
  pipeline: { stage: Stage; deals: number; value: number; expected_revenue: number }[]
  funnel: { stage: Stage; value: number; moved_on: number | null }[]
  follow_ups: FollowUp[]
  recent: TimelineEntry[]
}

/** A card dropped on the board: its new stage, and the card to sit above or null for the end. */
export type Move = { id: number; stage: Stage; before_id: number | null }
