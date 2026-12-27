import type { DealRow, Move, Stage } from '../../api/types'
import { addDays } from '../../lib/dates'
import { expectedRevenue } from '../../lib/money'
import { isOpen, PROBABILITY, STAGES } from '../../lib/stages'

export type Columns = Record<Stage, DealRow[]>
export type Totals = { count: number; value: number; expected: number }

const byPosition = (a: DealRow, b: DealRow) => a.position - b.position

/** The cards in each column. Won and Lost show the deals closed in the last 30 days, counting today. */
export function columnsOf(deals: DealRow[], today: string): Columns {
  const cutoff = addDays(today, -30)
  const shown = deals.filter((deal) => isOpen(deal.stage) || deal.closed_on! > cutoff).sort(byPosition)
  return Object.fromEntries(STAGES.map((stage) => [stage, shown.filter((deal) => deal.stage === stage)])) as Columns
}

/** What the server will do with a move, so the board can show it at once. Applying it twice changes nothing more. */
export function applyMove(deals: DealRow[], { id, stage, before_id }: Move, today: string): DealRow[] {
  const moving = deals.find((deal) => deal.id === id)
  if (!moving) return deals
  const moved =
    moving.stage === stage
      ? moving
      : { ...moving, stage, probability: PROBABILITY[stage], closed_on: isOpen(stage) ? null : today }

  const column = deals.filter((deal) => deal.stage === stage && deal.id !== id).sort(byPosition)
  const below = column.findIndex((deal) => deal.id === before_id)
  column.splice(below === -1 ? column.length : below, 0, moved)

  const places = new Map(column.map((deal, position) => [deal.id, { ...deal, position }]))
  return deals.map((deal) => places.get(deal.id) ?? deal)
}

export const totals = (deals: DealRow[]): Totals => ({
  count: deals.length,
  value: deals.reduce((total, deal) => total + deal.value, 0),
  expected: expectedRevenue(deals),
})

/** The card below the given one, or null when it's at the end. */
export const beforeId = (ids: number[], id: number) => ids[ids.indexOf(id) + 1] ?? null
