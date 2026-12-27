import { useMemo, useState } from 'react'
import { useMoveDeal, usePendingMoves } from '../../api/mutations'
import { useDeals } from '../../api/queries'
import type { DealRow, Stage } from '../../api/types'
import { Figures } from '../../components/Figures'
import { LoadState } from '../../components/LoadState'
import { today } from '../../lib/dates'
import { money } from '../../lib/money'
import { OPEN_STAGES } from '../../lib/stages'
import { DealForm } from '../deals/DealForm'
import { Board } from './Board'
import { applyMove, columnsOf, totals } from './boardState'

export function PipelinePage() {
  const { data, error, refetch } = useDeals()
  if (!data) return <LoadState error={error} onRetry={refetch} />
  return <Pipeline deals={data} />
}

function Pipeline({ deals }: { deals: DealRow[] }) {
  const day = today()
  const move = useMoveDeal()
  const pending = usePendingMoves()
  const [adding, setAdding] = useState<Stage>()
  const columns = useMemo(
    () =>
      columnsOf(
        pending.reduce((moved, one) => applyMove(moved, one, day), deals),
        day,
      ),
    [deals, pending, day],
  )
  const open = totals(OPEN_STAGES.flatMap((stage) => columns[stage]))
  return (
    <>
      <div className="mb-[22px] flex items-end gap-8">
        <h1 className="page-title">Pipeline</h1>
        <p className="max-w-[46ch] text-muted">
          The block on each card is as wide as the deal's value and as full as its probability of close.
        </p>
        <Figures
          className="ml-auto grid-cols-[auto_auto] gap-10"
          figures={{ 'Open pipeline': money(open.value), 'Expected revenue': money(open.expected) }}
        />
      </div>
      <Board columns={columns} onMove={(to) => move.mutate(to)} onAdd={setAdding} />
      {adding && <DealForm start={{ stage: adding }} onClose={() => setAdding(undefined)} />}
    </>
  )
}
