import { Pencil, Trash2 } from 'lucide-react'
import type { ReactNode } from 'react'
import { Panel } from './Panel'
import { PersonName } from './PersonName'

type Props = {
  name: string
  badge?: ReactNode
  details: Record<string, ReactNode>
  /** Who added the record and who last changed it, which end the details. */
  addedBy: string | null
  changedBy: string | null
  onEdit: () => void
  onDelete: () => void
  /** More panels under the details. */
  aside?: ReactNode
  children: ReactNode
}

const Detail = ({ term, value }: { term: string; value: ReactNode }) => (
  <div>
    <dt className="text-[13px] text-muted">{term}</dt>
    <dd className="font-medium wrap-anywhere whitespace-pre-line">
      {value ?? <span className="font-normal text-muted">Not set</span>}
    </dd>
  </div>
)

/** A record's page: its name, Edit and Delete, its details on the left and the rest beside them. */
export const RecordPage = ({ name, badge, details, addedBy, changedBy, onEdit, onDelete, aside, children }: Props) => (
  <>
    <div className="mb-[22px] flex items-center gap-3">
      <h1 className="page-title wrap-anywhere">{name}</h1>
      {badge}
      <button type="button" onClick={onEdit} className="btn ml-auto bg-panel hover:bg-line">
        <Pencil size={15} aria-hidden />
        Edit
      </button>
      <button type="button" onClick={onDelete} className="btn bg-panel hover:bg-line hover:text-alert-text">
        <Trash2 size={15} aria-hidden />
        Delete
      </button>
    </div>
    <div className="grid grid-cols-[380px_minmax(0,1fr)] items-start gap-4">
      <div className="grid gap-4">
        <Panel title="Details">
          <dl className="mt-1 grid gap-3">
            {Object.entries(details).map(([term, value]) => (
              <Detail key={term} term={term} value={value} />
            ))}
            <Detail term="Added by" value={<PersonName name={addedBy} />} />
            <Detail term="Last changed by" value={<PersonName name={changedBy} />} />
          </dl>
        </Panel>
        {aside}
      </div>
      <div className="grid gap-4">{children}</div>
    </div>
  </>
)
