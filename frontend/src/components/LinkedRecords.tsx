import { Plus } from 'lucide-react'
import type { ReactNode } from 'react'
import type { ContactRow, DealRow } from '../api/types'
import { closeDate, fullDate, isLate } from '../lib/dates'
import { money } from '../lib/money'
import { LateBadge, StageBadge, StatusBadge } from './Badge'
import { EmptyState } from './EmptyState'
import { Panel } from './Panel'
import { RecordLink } from './RecordLink'

type ListProps = { title: string; noun: string; onAdd: () => void; items: ReactNode[] }

function LinkedList({ title, noun, onAdd, items }: ListProps) {
  const add = (
    <button type="button" onClick={onAdd} className={items.length ? 'btn-quiet' : 'btn-main'}>
      <Plus size={16} aria-hidden />
      Add {noun}
    </button>
  )
  return (
    <Panel title={title} action={items.length > 0 && add}>
      {items.length > 0 ? (
        <ul className="mt-2 grid gap-1">{items}</ul>
      ) : (
        <EmptyState text={`No ${title.toLowerCase()} yet`}>{add}</EmptyState>
      )}
    </Panel>
  )
}

const Item = ({ link, note, badge }: { link: ReactNode; note: ReactNode; badge: ReactNode }) => (
  <li className="flex items-center justify-between gap-3 py-2">
    <div className="min-w-0 wrap-anywhere">
      {link}
      <p className="text-[13px] text-muted">{note}</p>
    </div>
    {badge}
  </li>
)

export const LinkedContacts = ({ contacts, onAdd }: { contacts: ContactRow[]; onAdd: () => void }) => (
  <LinkedList
    title="Contacts"
    noun="contact"
    onAdd={onAdd}
    items={contacts.map((contact) => (
      <Item
        key={contact.id}
        link={<RecordLink kind="contacts" id={contact.id} name={contact.name} className="font-semibold" />}
        note={contact.job_title}
        badge={<StatusBadge status={contact.status} />}
      />
    ))}
  />
)

export const LinkedDeals = ({ deals, onAdd }: { deals: DealRow[]; onAdd: () => void }) => (
  <LinkedList
    title="Deals"
    noun="deal"
    onAdd={onAdd}
    items={deals.map((deal) => (
      <Item
        key={deal.id}
        link={<RecordLink kind="deals" id={deal.id} name={deal.name} className="font-semibold" />}
        note={<DealNote deal={deal} />}
        badge={<StageBadge stage={deal.stage} />}
      />
    ))}
  />
)

function DealNote({ deal }: { deal: DealRow }) {
  const day = closeDate(deal)
  return (
    <span className="flex flex-wrap items-center gap-2">
      <span className="num font-medium text-ink">{money(deal.value)}</span>
      {day && <span className="num">{fullDate(day)}</span>}
      {isLate(deal) && <LateBadge />}
    </span>
  )
}
