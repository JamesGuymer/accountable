import { PointerActivationConstraints } from '@dnd-kit/dom'
import { move } from '@dnd-kit/helpers'
import { DragDropProvider, KeyboardSensor, PointerSensor } from '@dnd-kit/react'
import { useRef, useState } from 'react'
import type { Move, Stage } from '../../api/types'
import { STAGES } from '../../lib/stages'
import { beforeId, type Columns, totals } from './boardState'
import { CatchUp } from './CatchUp'
import { Column } from './Column'

type Order = Record<Stage, number[]>
type Props = { columns: Columns; onMove: (move: Move) => void; onAdd: (stage: Stage) => void }

/** A drag can start on a deal's name, which is a link, once the pointer has moved 5 pixels. */
const SENSORS = [
  PointerSensor.configure({
    activationConstraints: [new PointerActivationConstraints.Distance({ value: 5 })],
    preventActivation: () => false,
  }),
  KeyboardSensor,
]

const orderOf = (columns: Columns) =>
  Object.fromEntries(STAGES.map((stage) => [stage, columns[stage].map((deal) => deal.id)])) as Order

const place = (order: Order, id: number) => {
  const stage = STAGES.find((name) => order[name].includes(id))!
  return { stage, before_id: beforeId(order[stage], id) }
}

/** Where the cards are during a drag, and after it, along with the columns they were dropped on. */
type Dragged = { order: Order; droppedOn: Columns | null }

/** The six columns. While a card is dragged they follow it, and `onMove` is called when it lands somewhere new. */
export function Board({ columns, onMove, onAdd }: Props) {
  const [dragged, setDragged] = useState<Dragged | null>(null)
  const saved = orderOf(columns)
  // A card can be let go before its last step has been drawn, so the newest order is also kept here.
  const newest = useRef(saved)
  // A dropped card stays where it landed until the columns catch up with it.
  const isCurrent = dragged && (dragged.droppedOn === null || dragged.droppedOn === columns)
  const shown = isCurrent ? dragged.order : saved
  const deals = new Map(
    Object.values(columns)
      .flat()
      .map((deal) => [deal.id, deal]),
  )
  const largest = Math.max(1, ...[...deals.values()].map((deal) => deal.value))

  return (
    <DragDropProvider
      sensors={SENSORS}
      plugins={(defaults) => [...defaults, CatchUp]}
      onDragStart={() => {
        newest.current = saved
        setDragged({ order: saved, droppedOn: null })
      }}
      onDragOver={(event) => {
        newest.current = move(newest.current, event)
        setDragged({ order: newest.current, droppedOn: null })
      }}
      onDragEnd={(event) => {
        const id = Number(event.operation.source?.id)
        // The deal may have been deleted in another window during the drag.
        if (event.canceled || !deals.has(id)) return setDragged(null)
        const [from, to] = [place(saved, id), place(newest.current, id)]
        if (from.stage === to.stage && from.before_id === to.before_id) return setDragged(null)
        setDragged({ order: newest.current, droppedOn: columns })
        onMove({ id, ...to })
      }}
    >
      <div className="grid grid-cols-6 gap-2">
        {STAGES.map((stage) => (
          <Column
            key={stage}
            stage={stage}
            deals={shown[stage].flatMap((id) => deals.get(id) ?? [])}
            figures={totals(columns[stage])}
            largest={largest}
            onAdd={onAdd}
          />
        ))}
      </div>
    </DragDropProvider>
  )
}
