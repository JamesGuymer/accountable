import type { Stage } from '../api/types'

export const OPEN_STAGES: Stage[] = ['new', 'qualified', 'proposal', 'negotiation']
export const STAGES: Stage[] = [...OPEN_STAGES, 'won', 'lost']

/** The usual probability of close at each stage. */
export const PROBABILITY: Record<Stage, number> = {
  new: 10,
  qualified: 25,
  proposal: 50,
  negotiation: 75,
  won: 100,
  lost: 0,
}

export const isOpen = (stage: Stage) => OPEN_STAGES.includes(stage)

/** Stages, statuses and activity types are shown with a capital. */
export const label = (name: string) => name[0].toUpperCase() + name.slice(1)
