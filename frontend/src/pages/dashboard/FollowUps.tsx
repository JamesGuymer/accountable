import { Link } from 'react-router'
import type { FollowUp } from '../../api/types'
import { DoneButton } from '../../components/DoneButton'
import { EmptyState } from '../../components/EmptyState'
import { Panel } from '../../components/Panel'
import { dueLabel } from '../../lib/dates'
import { DayBlock } from './DayBlock'
import { OwnerLink } from './OwnerLink'

/** Every follow-up that isn't done, with the most overdue first. */
export const FollowUps = ({ followUps, today }: { followUps: FollowUp[]; today: string }) => (
  <Panel title="Follow-ups" compact>
    {followUps.length === 0 && (
      <EmptyState text="No follow-ups to do">
        <Link to="/contacts" className="btn-main">
          Add one from Contacts
        </Link>
      </EmptyState>
    )}
    <ul>
      {followUps.map((followUp) => (
        <Item key={followUp.id} followUp={followUp} today={today} />
      ))}
    </ul>
  </Panel>
)

function Item({ followUp, today }: { followUp: FollowUp; today: string }) {
  const { id, description, follow_up_on: day, organization_name } = followUp
  const overdue = day < today
  const isToday = day === today
  return (
    <li
      className={`grid grid-cols-[50px_minmax(0,1fr)_24px] gap-3 ${isToday ? '-mx-3 my-1.5 rounded-[10px] bg-green px-3 py-3.5 text-on-green' : 'py-[23px]'}`}
    >
      <DayBlock day={day} number={overdue ? 'text-alert-text' : ''} month={isToday ? '' : 'text-muted'} />
      <div className="wrap-anywhere">
        <p className="line-clamp-4 text-[15px] leading-[1.3] font-medium">{description}</p>
        <p className={isToday ? '' : 'text-muted'}>
          <span className="text-[13px]">
            <OwnerLink {...followUp} />
            {organization_name && `, ${organization_name}`}
          </span>
        </p>
        {day <= today && (
          <p className={`text-[13px] font-semibold ${overdue ? 'text-alert-text' : ''}`}>{dueLabel(day, today)}</p>
        )}
      </div>
      <div className="mt-[3px]">
        <DoneButton id={id} done={false} ring={isToday ? 'inset-ring-on-green hover:inset-ring-on-green' : undefined} />
      </div>
    </li>
  )
}
