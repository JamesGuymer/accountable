import { useState } from 'react'
import { useDeals } from '../../api/queries'
import type { DealRow } from '../../api/types'
import { LateBadge, StageBadge } from '../../components/Badge'
import { dealConsequences, DeleteDialog } from '../../components/DeleteDialog'
import { LoadState } from '../../components/LoadState'
import { RecordLink } from '../../components/RecordLink'
import { type Column, RecordTable } from '../../components/RecordTable'
import { closeDate, fullDate, isLate } from '../../lib/dates'
import { money } from '../../lib/money'
import { label, STAGES } from '../../lib/stages'
import { DealForm } from './DealForm'

const closes = (row: DealRow) => {
  const day = closeDate(row)
  return day ? fullDate(day) : ''
}

const COLUMNS: Column<DealRow>[] = [
  {
    heading: 'Name',
    sort: (row) => row.name,
    text: (row) => row.name,
    cell: (row) => <RecordLink kind="deals" id={row.id} name={row.name} className="font-semibold" />,
  },
  {
    heading: 'Organization',
    sort: (row) => row.organization_name,
    text: (row) => row.organization_name ?? '',
    cell: (row) => <RecordLink kind="organizations" id={row.organization_id} name={row.organization_name} />,
  },
  {
    heading: 'Main contact',
    sort: (row) => row.contact_name,
    text: (row) => row.contact_name ?? '',
    cell: (row) => <RecordLink kind="contacts" id={row.contact_id} name={row.contact_name} />,
  },
  {
    heading: 'Stage',
    sort: (row) => STAGES.indexOf(row.stage),
    text: (row) => label(row.stage),
    cell: (row) => <StageBadge stage={row.stage} />,
  },
  { heading: 'Value', sort: (row) => row.value, text: (row) => money(row.value), numeric: true },
  { heading: 'Probability', sort: (row) => row.probability, text: (row) => `${row.probability}%`, numeric: true },
  {
    heading: 'Close date',
    sort: closeDate,
    text: (row) => (isLate(row) ? `Late ${closes(row)}` : closes(row)),
    cell: (row) => (
      <span className="flex items-center justify-end gap-2">
        {isLate(row) && <LateBadge />}
        {closes(row)}
      </span>
    ),
    numeric: true,
  },
]

export function DealsPage() {
  const { data, error, refetch } = useDeals()
  const [form, setForm] = useState<{ deal?: DealRow }>()
  const [deleting, setDeleting] = useState<DealRow>()
  if (!data) return <LoadState error={error} onRetry={refetch} />
  return (
    <>
      <RecordTable
        title="Deals"
        noun="deal"
        rows={data}
        columns={COLUMNS}
        sortedBy="Close date"
        descending
        onAdd={() => setForm({})}
        onEdit={(deal) => setForm({ deal })}
        onDelete={setDeleting}
      />
      {form && <DealForm {...form} onClose={() => setForm(undefined)} />}
      {deleting && (
        <DeleteDialog
          kind="deals"
          id={deleting.id}
          name={deleting.name}
          consequences={dealConsequences(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
