import { useDroppable } from '@dnd-kit/react'
import { CollisionPriority } from '@dnd-kit/abstract'
import { Plus } from 'lucide-react'
import type { DealRow, Stage } from '../../api/types'
import { money } from '../../lib/money'
import { isOpen, label } from '../../lib/stages'
import type { Totals } from './boardState'
import { Card } from './Card'

type Props = { stage: Stage; deals: DealRow[]; figures: Totals; largest: number; onAdd: (stage: Stage) => void }

/** One stage of the board: its figures, a button to add a deal, and its cards. */
export function Column({ stage, deals, figures, largest, onAdd }: Props) {
  const { ref } = useDroppable({
    id: stage,
    type: 'column',
    accept: 'deal',
    collisionPriority: CollisionPriority.Low,
  })
  return (
    <section ref={ref} aria-label={label(stage)} data-stage={stage} className="rounded-[14px] bg-stage-tint">
      <div className={`rounded-t-[14px] bg-stage px-3.5 pt-3.5 pb-3 ${ON_DARK.includes(stage) ? 'text-white' : ''}`}>
        <h2 className="text-[19px] font-bold">{label(stage)}</h2>
        <p className="num text-[25px] leading-[1.15] font-bold tracking-[-0.07em] wrap-anywhere">
          {money(figures.value)}
        </p>
      </div>
      <div className="flex items-center justify-between pt-2.5 pr-2 pb-2 pl-3.5 text-[13px] leading-[1.35]">
        <p>
          {figures.count} {figures.count === 1 ? 'deal' : 'deals'}
          <br />
          {isOpen(stage) ? (
            <>
              <span className="num">{money(figures.expected)}</span> expected
            </>
          ) : (
            'Last 30 days'
          )}
        </p>
        <button
          type="button"
          aria-label={`Add a deal in ${label(stage)}`}
          onClick={() => onAdd(stage)}
          className="rounded-lg bg-white p-2 hover:bg-ink hover:text-white"
        >
          <Plus size={16} aria-hidden />
        </button>
      </div>
      <div className="grid gap-1.5 px-1.5 pb-1.5">
        {deals.length === 0 && <p className="px-2 py-1 text-[13px]">No deals</p>}
        {deals.map((deal, index) => (
          <Card key={deal.id} deal={{ ...deal, stage }} index={index} largest={largest} />
        ))}
      </div>
    </section>
  )
}

const ON_DARK: Stage[] = ['negotiation', 'won', 'lost']
