import { Link } from 'react-router'
import { Funnel, FunnelChart, Tooltip } from 'recharts'
import type { Dashboard, Stage } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { Panel } from '../../components/Panel'
import { compactMoney, money } from '../../lib/money'
import { label } from '../../lib/stages'
import { chartTip } from './chartTip'
import { bandPath, halfWidths, labelFits } from './funnelShape'

type Step = Dashboard['funnel'][number] & { place: number }

const [BAND, GAP, SHARES] = [60, 3, 118]
const LIGHT_TEXT: Stage[] = ['negotiation', 'won']

/** The value of the deals that reached each stage, and the share of it that moved on. */
export function SalesFunnel({ funnel }: { funnel: Dashboard['funnel'] }) {
  const steps: Step[] = funnel.map((step, place) => ({ ...step, place }))
  const values = steps.map((step) => step.value)
  return (
    <Panel title="Sales funnel" compact>
      <p className="text-[13px] text-muted">Value of the deals that reached each stage</p>
      {values[0] === 0 ? (
        <EmptyState text="No deals with a value yet">
          <Link to="/deals" className="btn-main">
            Go to deals
          </Link>
        </EmptyState>
      ) : (
        <figure aria-label="Sales funnel" className="mt-4" style={{ marginBottom: -GAP }}>
          <FunnelChart
            responsive
            style={{ width: '100%', height: steps.length * (BAND + GAP) }}
            margin={{ top: 0, right: SHARES, bottom: 0, left: 0 }}
          >
            <Funnel
              data={steps}
              dataKey="value"
              nameKey="stage"
              lastShapeType="rectangle"
              isAnimationActive={false}
              shape={({ y, payload, parentViewBox }) => (
                <Band step={payload} top={y} values={values} left={parentViewBox.x} width={parentViewBox.width} />
              )}
            />
            <Tooltip
              isAnimationActive={false}
              content={chartTip(({ stage, value }: Step) => `${label(stage)}: ${money(value)}`)}
            />
          </FunnelChart>
        </figure>
      )}
    </Panel>
  )
}

type BandProps = { step: Step; top: number; values: number[]; left: number; width: number }

function Band({ step: { stage, value, moved_on, place }, top, values, left, width }: BandProps) {
  const half = halfWidths(values, width)
  const center = left + width / 2
  const widest = Math.max(half[place], half[place + 1] ?? 0)
  const inside = labelFits(half, place, label(stage), compactMoney(value))
  const text = {
    x: inside ? center : center + widest + 10,
    textAnchor: inside ? ('middle' as const) : ('start' as const),
    className: inside && LIGHT_TEXT.includes(stage) ? 'fill-white' : 'fill-ink',
  }
  return (
    <g data-stage={stage}>
      <path d={bandPath({ center, top, height: BAND, half }, place)} className="fill-stage" />
      <text {...text} y={top + 24} fontSize={16} fontWeight={700}>
        {label(stage)}
      </text>
      <text {...text} y={top + 45} fontSize={19} fontWeight={700} fontFamily="var(--font-mono)" letterSpacing="-0.05em">
        {compactMoney(value)}
      </text>
      {moved_on !== null && (
        <Share
          percentage={moved_on}
          from={center + half[place + 1] + 8}
          to={left + width + 12}
          y={top + BAND + GAP / 2}
        />
      )}
    </g>
  )
}

/** A thin line from the join below a band to the share that moved on. */
const Share = ({ percentage, from, to, y }: { percentage: number; from: number; to: number; y: number }) => (
  <>
    <line x1={from} x2={to} y1={y} y2={y} stroke="#c3d0d4" />
    <text x={to + 8} y={y + 4.5} fontSize={13} fontWeight={500} className="fill-muted">
      <tspan fontSize={14} fontWeight={600} fontFamily="var(--font-mono)" className="fill-ink">
        {percentage}%
      </tspan>
      {' moved on'}
    </text>
  </>
)
