import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useOrganization } from '../../api/queries'
import { DeleteDialog, organizationConsequences } from '../../components/DeleteDialog'
import { LinkedContacts, LinkedDeals } from '../../components/LinkedRecords'
import { isGone, LoadState } from '../../components/LoadState'
import { RecordPage } from '../../components/RecordPage'
import { useRecordId } from '../../lib/useRecordId'
import { ContactForm } from '../contacts/ContactForm'
import { DealForm } from '../deals/DealForm'
import { OrganizationForm } from './OrganizationForm'
import { WebsiteLink } from './WebsiteLink'

const TABLE = { to: '/organizations', name: 'organizations' }

export function OrganizationPage() {
  const id = useRecordId()
  const { data: organization, error, refetch } = useOrganization(id)
  const [open, setOpen] = useState<'edit' | 'delete' | 'contact' | 'deal'>()
  const navigate = useNavigate()
  if (!organization || isGone(error)) return <LoadState error={error} onRetry={refetch} back={TABLE} />
  const close = () => setOpen(undefined)
  return (
    <RecordPage
      name={organization.name}
      details={{
        Industry: organization.industry,
        Website: organization.website && <WebsiteLink website={organization.website} />,
        Notes: organization.notes,
      }}
      addedBy={organization.added_by_name}
      changedBy={organization.changed_by_name}
      onEdit={() => setOpen('edit')}
      onDelete={() => setOpen('delete')}
    >
      <LinkedContacts contacts={organization.contacts} onAdd={() => setOpen('contact')} />
      <LinkedDeals deals={organization.deals} onAdd={() => setOpen('deal')} />
      {open === 'edit' && <OrganizationForm organization={organization} onClose={close} />}
      {open === 'contact' && <ContactForm organizationId={id} onClose={close} />}
      {open === 'deal' && <DealForm start={{ organization_id: id }} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          kind="organizations"
          id={id}
          name={organization.name}
          consequences={organizationConsequences(organization)}
          onClose={close}
          onDeleted={() => navigate(TABLE.to, { replace: true })}
        />
      )}
    </RecordPage>
  )
}
