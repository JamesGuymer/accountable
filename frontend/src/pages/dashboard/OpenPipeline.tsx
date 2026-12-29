import type { Dashboard } from '../../api/types'
import { Panel } from '../../components/Panel'
import { count } from '../../lib/count'
import { money } from '../../lib/money'
import { label } from '../../lib/stages'

type Row = Dashboard['pipeline'][number]

/** A bar for each open stage: the pale part is the total value and the solid part the expected revenue. */
export function OpenPipeline({ pipeline }: { pipeline: Row[] }) {
  const largest = Math.max(1, ...pipeline.map((row) => row.value))
  return (
    <Panel title="Open pipeline by stage" action={<Key />} compact>
      <ul className="mt-4 grid gap-4">
        {pipeline.map((row) => (
          <StageRow key={row.stage} row={row} largest={largest} />
        ))}
      </ul>
    </Panel>
  )
}

const Key = () => (
  <p data-stage="won" className="flex gap-4 text-[13px] text-muted">
    <span className="flex items-center gap-1.5">
      <i className="size-2.5 rounded-[3px] bg-stage" />
      Expected revenue
    </span>
    <span className="flex items-center gap-1.5">
      <i className="size-2.5 rounded-[3px] bg-stage-tint" />
      Total value
    </span>
  </p>
)

function StageRow({ row: { stage, deals, value, expected_revenue }, largest }: { row: Row; largest: number }) {
  const width = (dollars: number) => ({ width: `${(dollars / largest) * 100}%` })
  return (
    <li data-stage={stage} className="group relative grid grid-cols-[116px_1fr] items-center gap-3.5">
      <div>
        <h3>{label(stage)}</h3>
        <span className="text-muted">{count(deals, 'deal')}</span>
      </div>
      <div>
        <p className="num mb-[5px] flex justify-between text-[13px]">
          <span>{money(expected_revenue)}</span>
          <span className="text-muted">{money(value)}</span>
        </p>
        <div className="relative h-3.5">
          <i className="absolute inset-y-0 left-0 rounded-r-sm bg-stage-tint" style={width(value)} />
          <i className="absolute inset-y-0 left-0 rounded-r-sm bg-stage" style={width(expected_revenue)} />
        </div>
      </div>
      <p className="tip invisible absolute top-full right-0 z-10 mt-1 group-hover:visible">
        {label(stage)}: {money(expected_revenue)} expected from {money(value)}
      </p>
    </li>
  )
}
