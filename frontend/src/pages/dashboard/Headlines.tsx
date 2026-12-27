import type { Dashboard } from '../../api/types'
import { Figures } from '../../components/Figures'
import { money } from '../../lib/money'

export const Headlines = ({ headline }: { headline: Dashboard['headline'] }) => (
  <section aria-label="Headline figures" className="panel">
    <Figures
      className="grid-cols-2 gap-4 min-[1400px]:grid-cols-[repeat(4,auto)] min-[1400px]:justify-between"
      figures={{
        'Open pipeline': money(headline.open_value),
        'Expected revenue': money(headline.expected_revenue),
        'Revenue won this month': money(headline.won_revenue),
        'Deals won this month': String(headline.won_deals),
      }}
    />
  </section>
)
