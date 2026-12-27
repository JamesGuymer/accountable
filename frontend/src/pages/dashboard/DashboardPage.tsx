import { useDashboard } from '../../api/queries'
import { LoadState } from '../../components/LoadState'
import { longDay, today } from '../../lib/dates'
import { dueSummary } from './dueSummary'
import { FollowUps } from './FollowUps'
import { Headlines } from './Headlines'
import { MonthlyCharts } from './MonthlyCharts'
import { OpenPipeline } from './OpenPipeline'
import { RecentActivity } from './RecentActivity'
import { SalesFunnel } from './SalesFunnel'

/** What has happened, where things stand and what to do next. */
export function DashboardPage() {
  const day = today()
  const { data, error, refetch } = useDashboard(day)
  if (!data) return <LoadState error={error} onRetry={refetch} />
  return (
    <>
      <div className="mb-[22px] flex items-baseline gap-5">
        <h1 className="page-title">{longDay(day)}</h1>
        <p className="font-serif text-[23px] leading-[1.2]">
          {dueSummary(
            data.follow_ups.map((one) => one.follow_up_on),
            day,
          )}
        </p>
      </div>
      <div className="grid grid-cols-[290px_minmax(0,1fr)_356px] gap-4">
        <RecentActivity entries={data.recent} />
        <div className="grid content-start gap-4">
          <Headlines headline={data.headline} />
          <OpenPipeline pipeline={data.pipeline} />
          <MonthlyCharts months={data.months} />
          <SalesFunnel funnel={data.funnel} />
        </div>
        <FollowUps followUps={data.follow_ups} today={day} />
      </div>
    </>
  )
}
