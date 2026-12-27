import { SortableKeyboardPlugin } from '@dnd-kit/dom/sortable'
import { useSortable } from '@dnd-kit/react/sortable'
import { Link } from 'react-router'
import type { DealRow } from '../../api/types'
import { LateBadge } from '../../components/Badge'
import { closeDate, isLate, shortDate } from '../../lib/dates'
import { money } from '../../lib/money'

/**
 * Leaves out the library's other plugin, which moves cards in the page by itself while React is busy. React then
 * fails to find them, and the whole page goes blank.
 */
const PLUGINS = [SortableKeyboardPlugin]

type Props = { deal: DealRow; index: number; largest: number }

/** A deal on the board. The whole card drags, and its name opens the deal. */
export function Card({ deal, index, largest }: Props) {
  const { ref, isDragging } = useSortable({
    id: deal.id,
    index,
    group: deal.stage,
    type: 'deal',
    accept: 'deal',
    plugins: PLUGINS,
  })
  const closes = closeDate(deal)
  return (
    <article
      ref={ref}
      role="group"
      aria-label={deal.organization_name ? `${deal.name}, ${deal.organization_name}` : deal.name}
      className={`cursor-grab overflow-hidden rounded-[9px] bg-white ${isDragging ? 'shadow-lg shadow-ink/20' : ''}`}
    >
      <div className="px-[11px] pt-3">
        <h3 className="text-[14.5px] leading-tight wrap-anywhere">
          <Link to={`/deals/${deal.id}`} draggable={false} className="underline-offset-3 hover:underline">
            {deal.name}
          </Link>
        </h3>
        <p className="text-[13px] wrap-anywhere text-muted">{deal.organization_name}</p>
        <div className="mt-2 mb-[9px] flex flex-wrap items-center justify-between gap-x-2 gap-y-1 text-[13px] whitespace-nowrap">
          <span className="num text-[15.5px] font-bold tracking-[-0.05em]">{money(deal.value)}</span>
          {closes && (
            <span className="ml-auto flex items-center gap-[5px]">
              {isLate(deal) && <LateBadge />}
              <span className="num font-medium">{shortDate(closes)}</span>
            </span>
          )}
        </div>
      </div>
      <ValueBlock deal={deal} largest={largest} />
    </article>
  )
}

/** As wide as the deal's value and as full as its probability of close. */
function ValueBlock({ deal, largest }: { deal: DealRow; largest: number }) {
  return (
    <div className="h-6">
      <div
        title={`${money(deal.value)} at ${deal.probability}%`}
        className="flex h-full flex-col justify-end overflow-hidden rounded-tr-[3px] bg-stage-tint"
        style={{ width: `${(deal.value / largest) * 100}%` }}
      >
        <div className="bg-stage" style={{ height: `${deal.probability}%` }} />
      </div>
    </div>
  )
}
