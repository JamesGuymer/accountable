import type { ReactNode } from 'react'
import { Area, Bar, CartesianGrid, ComposedChart, Tooltip, XAxis, YAxis } from 'recharts'
import type { Dashboard } from '../../api/types'
import { Panel } from '../../components/Panel'
import { count } from '../../lib/count'
import { shortMonth } from '../../lib/dates'
import { compactMoney, money } from '../../lib/money'
import { chartTip } from './chartTip'

type Month = Dashboard['months'][number]

const TICK = { fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-mono)', fill: 'var(--color-muted)' }
const FIGURE = { fontSize: 14, fontWeight: 600, fontFamily: 'var(--font-mono)', fill: 'var(--color-ink)' }

/** Revenue as a line and deals as bars, one above the other, with one row of months under both. */
export const MonthlyCharts = ({ months }: { months: Month[] }) => (
  <Panel title="Won in the last 12 months" compact>
    <Chart
      title="Revenue"
      name="Revenue won in each of the last 12 months"
      months={months}
      height={170}
      lines={4}
      format={compactMoney}
      tip={(month) => `${shortMonth(month.month)}: ${money(month.revenue)} won`}
    >
      <Area
        dataKey="revenue"
        type="linear"
        stroke="var(--color-ink)"
        strokeWidth={2.5}
        fill="var(--color-ink)"
        fillOpacity={0.1}
        isAnimationActive={false}
        activeDot={{ r: 5, fill: 'var(--color-ink)', stroke: 'var(--color-panel)' }}
        dot={({ cx, cy, index, payload }) => (
          <g key={index}>{index === months.length - 1 && <LastPoint x={cx!} y={cy!} month={payload} />}</g>
        )}
      />
    </Chart>
    <Chart
      title="Deals"
      name="Deals won in each of the last 12 months"
      months={months}
      height={116}
      lines={3}
      format={String}
      tip={(month) => `${shortMonth(month.month)}: ${count(month.deals, 'deal')} won`}
      showMonths
    >
      <Bar
        dataKey="deals"
        fill="var(--color-ink)"
        maxBarSize={24}
        radius={[4, 4, 0, 0]}
        isAnimationActive={false}
        label={({ x, y, width, index, value }) =>
          index === months.length - 1 ? (
            <text key={index} x={Number(x) + Number(width) / 2} y={Number(y) - 7} textAnchor="middle" style={FIGURE}>
              {value}
            </text>
          ) : (
            <g key={index} />
          )
        }
      />
    </Chart>
  </Panel>
)

const LastPoint = ({ x, y, month }: { x: number; y: number; month: Month }) => (
  <>
    <circle cx={x} cy={y} r={6} fill="var(--color-ink)" stroke="var(--color-panel)" strokeWidth={2} />
    <text x={x - 14} y={y - 6} textAnchor="end" style={FIGURE}>
      {money(month.revenue)}
    </text>
  </>
)

type ChartProps = {
  title: string
  name: string
  months: Month[]
  height: number
  /** How many lines the grid has. */
  lines: number
  format: (value: number) => string
  tip: (month: Month) => string
  showMonths?: boolean
  children: ReactNode
}

function Chart({ title, name, months, height, lines, format, tip, showMonths = false, children }: ChartProps) {
  return (
    <figure aria-label={name} className="mt-2.5">
      <figcaption className="text-[13px] font-medium tracking-[-0.01em] text-muted">{title}</figcaption>
      <ComposedChart
        responsive
        data={months}
        style={{ width: '100%', height }}
        margin={{ top: 26, right: 0, bottom: showMonths ? 0 : 8, left: 0 }}
        barCategoryGap="20%"
      >
        <CartesianGrid vertical={false} stroke="var(--color-line)" />
        <XAxis
          dataKey="month"
          scale="band"
          interval={0}
          height={showMonths ? 26 : 0}
          tick={showMonths && TICK}
          tickMargin={7.5}
          tickFormatter={shortMonth}
          axisLine={false}
          tickLine={false}
        />
        <YAxis
          width={46}
          tickCount={lines}
          interval={0}
          allowDecimals={false}
          axisLine={false}
          tickLine={false}
          tick={({ y, payload }) => (
            <text x={0} y={Number(y) + 4} style={TICK}>
              {format(payload.value)}
            </text>
          )}
        />
        <Tooltip isAnimationActive={false} cursor={{ stroke: 'var(--color-muted)' }} content={chartTip(tip)} />
        {children}
      </ComposedChart>
    </figure>
  )
}
