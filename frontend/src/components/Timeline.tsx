import { ArrowRightLeft, Mail, Pencil, Phone, Plus, StickyNote, Trash2 } from 'lucide-react'
import { useState } from 'react'
import { useTimeline } from '../api/queries'
import type { TimelineEntry } from '../api/types'
import { dueLabel, fullDate, fullMoment, today } from '../lib/dates'
import { label } from '../lib/stages'
import { ActivityForm } from './ActivityForm'
import { activityConsequences, DeleteDialog } from './DeleteDialog'
import { DoneButton } from './DoneButton'
import { EmptyState } from './EmptyState'
import { LoadState } from './LoadState'
import { Panel } from './Panel'
import { PersonName } from './PersonName'
import { RecordLink } from './RecordLink'

export const ENTRY_ICONS = { note: StickyNote, call: Phone, email: Mail, stage_change: ArrowRightLeft }

/** What an entry says: an activity's description, or the stages a deal moved between. */
export const entryText = (entry: TimelineEntry) =>
  entry.kind === 'activity' ? entry.description! : `Moved from ${label(entry.from_stage!)} to ${label(entry.to_stage!)}`

type Props = { kind: 'contacts' | 'deals'; id: number }

/** Everything that has happened with a contact or a deal, newest first. */
export function Timeline({ kind, id }: Props) {
  const { data, error, refetch } = useTimeline(kind, id)
  const [form, setForm] = useState<{ activity?: TimelineEntry }>()
  const [deleting, setDeleting] = useState<TimelineEntry>()
  const logButton = (
    <button type="button" className="btn-main" onClick={() => setForm({})}>
      <Plus size={16} aria-hidden />
      Log activity
    </button>
  )
  return (
    <Panel title="Timeline" action={data?.length !== 0 && logButton}>
      {!data && <LoadState error={error} onRetry={refetch} />}
      {data?.length === 0 && <EmptyState text="No activity yet">{logButton}</EmptyState>}
      <ul className="mt-2 grid gap-1">
        {data?.map((entry) => (
          <Entry
            key={`${entry.kind} ${entry.id}`}
            entry={entry}
            showDeal={kind === 'contacts'}
            onEdit={() => setForm({ activity: entry })}
            onDelete={() => setDeleting(entry)}
          />
        ))}
      </ul>
      {form && (
        <ActivityForm
          {...form}
          owner={kind === 'contacts' ? { contact_id: id } : { deal_id: id }}
          onClose={() => setForm(undefined)}
        />
      )}
      {deleting && (
        <DeleteDialog
          kind="activities"
          id={deleting.id}
          name={`this ${deleting.type}`}
          consequences={activityConsequences(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </Panel>
  )
}

type EntryProps = { entry: TimelineEntry; showDeal: boolean; onEdit: () => void; onDelete: () => void }

function Entry({ entry, showDeal, onEdit, onDelete }: EntryProps) {
  const isActivity = entry.kind === 'activity'
  const Icon = ENTRY_ICONS[entry.type ?? 'stage_change']
  return (
    <li className="grid grid-cols-[34px_minmax(0,1fr)_auto] gap-3 py-2.5">
      <span
        data-stage={entry.to_stage ?? undefined}
        className={`grid size-[34px] place-items-center rounded-[10px] ${isActivity ? 'bg-page' : 'bg-stage-tint text-stage-text'}`}
      >
        <Icon size={16} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="flex flex-wrap gap-x-2 text-[13px] text-muted">
          <span>{entry.type ? label(entry.type) : 'Stage'}</span>
          <span className="num">{fullMoment(entry.moment)}</span>
          {isActivity && (
            <span>
              <PersonName name={entry.added_by_name} />
            </span>
          )}
          {showDeal && entry.deal && (
            <RecordLink kind="deals" id={entry.deal.id} name={entry.deal.name} className="font-semibold text-ink" />
          )}
        </p>
        <p className="font-medium wrap-anywhere whitespace-pre-line">{entryText(entry)}</p>
        {entry.follow_up_on && <FollowUp entry={entry} day={entry.follow_up_on} />}
      </div>
      {isActivity && (
        <div className="whitespace-nowrap">
          <button type="button" aria-label="Edit" title="Edit" onClick={onEdit} className="btn-icon hover:bg-page">
            <Pencil size={15} aria-hidden />
          </button>
          <button
            type="button"
            aria-label="Delete"
            title="Delete"
            onClick={onDelete}
            className="btn-icon hover:bg-page hover:text-alert-text"
          >
            <Trash2 size={15} aria-hidden />
          </button>
        </div>
      )}
    </li>
  )
}

function FollowUp({ entry, day }: { entry: TimelineEntry; day: string }) {
  const overdue = !entry.done && day < today()
  return (
    <div className="mt-2 flex items-center gap-2 text-[13px]">
      <DoneButton id={entry.id} done={entry.done!} />
      <p className={overdue ? 'font-semibold text-alert-text' : 'text-muted'}>
        {entry.done ? 'Followed up, was due ' : 'Follow up '}
        <span className="num">{fullDate(day)}</span>
        {!entry.done && day <= today() && `, ${dueLabel(day).toLowerCase()}`}
      </p>
    </div>
  )
}
