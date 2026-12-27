import { useMemo, useState } from 'react'
import { useContacts } from '../../api/queries'
import type { ContactRow } from '../../api/types'
import { StatusBadge } from '../../components/Badge'
import { contactConsequences, DeleteDialog } from '../../components/DeleteDialog'
import { LoadState } from '../../components/LoadState'
import { RecordLink } from '../../components/RecordLink'
import { type Column, RecordTable } from '../../components/RecordTable'
import { label } from '../../lib/stages'
import { ContactForm, STATUSES } from './ContactForm'
import { type StatusChoice, StatusFilter } from './StatusFilter'

const COLUMNS: Column<ContactRow>[] = [
  {
    heading: 'Name',
    sort: (row) => row.name,
    text: (row) => row.name,
    cell: (row) => <RecordLink kind="contacts" id={row.id} name={row.name} className="font-semibold" />,
  },
  {
    heading: 'Organization',
    sort: (row) => row.organization_name,
    text: (row) => row.organization_name ?? '',
    cell: (row) => <RecordLink kind="organizations" id={row.organization_id} name={row.organization_name} />,
  },
  { heading: 'Job title', sort: (row) => row.job_title, text: (row) => row.job_title ?? '' },
  { heading: 'Email', sort: (row) => row.email, text: (row) => row.email ?? '' },
  {
    heading: 'Phone',
    sort: (row) => row.phone,
    text: (row) => row.phone ?? '',
    cell: (row) => <span className="num whitespace-nowrap">{row.phone}</span>,
  },
  {
    heading: 'Status',
    sort: (row) => STATUSES.indexOf(row.status),
    text: (row) => label(row.status),
    cell: (row) => <StatusBadge status={row.status} />,
  },
]

export function ContactsPage() {
  const { data, error, refetch } = useContacts()
  const [status, setStatus] = useState<StatusChoice>('all')
  const [form, setForm] = useState<{ contact?: ContactRow }>()
  const [deleting, setDeleting] = useState<ContactRow>()
  const rows = useMemo(() => data?.filter((contact) => status === 'all' || contact.status === status), [data, status])
  if (!data || !rows) return <LoadState error={error} onRetry={refetch} />
  return (
    <>
      <RecordTable
        title="Contacts"
        noun="contact"
        rows={rows}
        columns={COLUMNS}
        sortedBy="Name"
        onAdd={() => setForm({})}
        onEdit={(contact) => setForm({ contact })}
        onDelete={setDeleting}
        filter={{
          control: <StatusFilter value={status} onChange={setStatus} />,
          active: rows.length < data.length,
          clear: () => setStatus('all'),
        }}
      />
      {form && <ContactForm {...form} onClose={() => setForm(undefined)} />}
      {deleting && (
        <DeleteDialog
          kind="contacts"
          id={deleting.id}
          name={deleting.name}
          consequences={contactConsequences(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
