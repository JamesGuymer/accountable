import { Link } from 'react-router'
import type { TimelineEntry } from '../../api/types'
import { EmptyState } from '../../components/EmptyState'
import { Panel } from '../../components/Panel'
import { PersonName } from '../../components/PersonName'
import { ENTRY_ICONS, entryText } from '../../components/Timeline'
import { shortTime, today } from '../../lib/dates'
import { label } from '../../lib/stages'
import { DayBlock } from './DayBlock'
import { OwnerLink } from './OwnerLink'

/** The latest activities and stage changes, grouped by day. */
export function RecentActivity({ entries }: { entries: TimelineEntry[] }) {
  const days = Object.entries(Object.groupBy(entries, (entry) => today(new Date(entry.moment))))
  return (
    <Panel title="Recent activity" compact>
      {entries.length === 0 && (
        <EmptyState text="No activity yet">
          <Link to="/contacts" className="btn-main">
            Log activity from Contacts
          </Link>
        </EmptyState>
      )}
      {days.map(([day, onDay]) => (
        <div key={day} className="grid grid-cols-[50px_minmax(0,1fr)] gap-3 py-[21px]">
          <DayBlock day={day} />
          <ul className="grid gap-3 pt-0.5">
            {onDay!.map((entry) => (
              <Entry key={`${entry.kind} ${entry.id}`} entry={entry} />
            ))}
          </ul>
        </div>
      ))}
    </Panel>
  )
}

function Entry({ entry }: { entry: TimelineEntry }) {
  const Icon = ENTRY_ICONS[entry.type ?? 'stage_change']
  return (
    <li className="wrap-anywhere">
      <p className="line-clamp-4 font-medium">{entryText(entry)}</p>
      <p className="text-muted">
        <span className="text-[13px]">
          <OwnerLink {...entry} />
        </span>
      </p>
      <p className="flex items-start gap-1.5 text-[12.5px] font-medium text-muted">
        <Icon size={13} aria-hidden className="mt-0.5 shrink-0" />
        <span>
          {entry.type ? label(entry.type) : 'Stage change'}, <span className="num">{shortTime(entry.moment)}</span>
          {entry.kind === 'activity' && (
            <>
              , <PersonName name={entry.added_by_name} />
            </>
          )}
        </span>
      </p>
    </li>
  )
}
