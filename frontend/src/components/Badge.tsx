import type { Stage, Status } from '../api/types'
import { label } from '../lib/stages'

/** Marks an open deal whose expected close date has passed. */
export const LateBadge = ({ className = '' }: { className?: string }) => (
  <span
    className={`rounded-md bg-alert-tint px-1.5 py-1 font-sans text-xs leading-none font-semibold tracking-normal text-alert-text ${className}`}
  >
    Late
  </span>
)

const Tinted = ({ colors, text }: { colors: Stage; text: string }) => (
  <span
    data-stage={colors}
    className="inline-block rounded-md bg-stage-tint whitespace-nowrap px-2 py-1 text-xs leading-none font-semibold text-stage-text"
  >
    {text}
  </span>
)

export const StageBadge = ({ stage }: { stage: Stage }) => <Tinted colors={stage} text={label(stage)} />

/** A status borrows a stage's colors. */
const STATUS_COLORS: Record<Status, Stage> = { lead: 'negotiation', qualified: 'qualified', customer: 'new' }

export const StatusBadge = ({ status }: { status: Status }) => (
  <Tinted colors={STATUS_COLORS[status]} text={label(status)} />
)
