import { useState } from 'react'
import { useOrganizations } from '../../api/queries'
import type { OrganizationRow } from '../../api/types'
import { DeleteDialog, organizationConsequences } from '../../components/DeleteDialog'
import { LoadState } from '../../components/LoadState'
import { RecordLink } from '../../components/RecordLink'
import { type Column, RecordTable } from '../../components/RecordTable'
import { OrganizationForm } from './OrganizationForm'
import { WebsiteLink } from './WebsiteLink'

const COLUMNS: Column<OrganizationRow>[] = [
  {
    heading: 'Name',
    sort: (row) => row.name,
    text: (row) => row.name,
    cell: (row) => <RecordLink kind="organizations" id={row.id} name={row.name} className="font-semibold" />,
  },
  { heading: 'Industry', sort: (row) => row.industry, text: (row) => row.industry ?? '' },
  {
    heading: 'Website',
    sort: (row) => row.website,
    text: (row) => row.website ?? '',
    cell: (row) => row.website && <WebsiteLink website={row.website} />,
  },
  { heading: 'Contacts', sort: (row) => row.contact_count, text: (row) => String(row.contact_count), numeric: true },
  {
    heading: 'Open deals',
    sort: (row) => row.open_deal_count,
    text: (row) => String(row.open_deal_count),
    numeric: true,
  },
]

export function OrganizationsPage() {
  const { data, error, refetch } = useOrganizations()
  const [form, setForm] = useState<{ organization?: OrganizationRow }>()
  const [deleting, setDeleting] = useState<OrganizationRow>()
  if (!data) return <LoadState error={error} onRetry={refetch} />
  return (
    <>
      <RecordTable
        title="Organizations"
        noun="organization"
        rows={data}
        columns={COLUMNS}
        sortedBy="Name"
        onAdd={() => setForm({})}
        onEdit={(organization) => setForm({ organization })}
        onDelete={setDeleting}
      />
      {form && <OrganizationForm {...form} onClose={() => setForm(undefined)} />}
      {deleting && (
        <DeleteDialog
          kind="organizations"
          id={deleting.id}
          name={deleting.name}
          consequences={organizationConsequences(deleting)}
          onClose={() => setDeleting(undefined)}
        />
      )}
    </>
  )
}
