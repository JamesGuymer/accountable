import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useContact } from '../../api/queries'
import { StatusBadge } from '../../components/Badge'
import { contactConsequences, DeleteDialog } from '../../components/DeleteDialog'
import { LinkedDeals } from '../../components/LinkedRecords'
import { isGone, LoadState } from '../../components/LoadState'
import { RecordLink } from '../../components/RecordLink'
import { RecordPage } from '../../components/RecordPage'
import { Timeline } from '../../components/Timeline'
import { useRecordId } from '../../lib/useRecordId'
import { DealForm } from '../deals/DealForm'
import { ContactForm } from './ContactForm'

const TABLE = { to: '/contacts', name: 'contacts' }

export function ContactPage() {
  const id = useRecordId()
  const { data: contact, error, refetch } = useContact(id)
  const [open, setOpen] = useState<'edit' | 'delete' | 'deal'>()
  const navigate = useNavigate()
  if (!contact || isGone(error)) return <LoadState error={error} onRetry={refetch} back={TABLE} />
  const close = () => setOpen(undefined)
  return (
    <RecordPage
      name={contact.name}
      badge={<StatusBadge status={contact.status} />}
      details={{
        Organization: contact.organization_id && (
          <RecordLink kind="organizations" id={contact.organization_id} name={contact.organization_name} />
        ),
        'Job title': contact.job_title,
        Email: contact.email && (
          <a href={`mailto:${contact.email}`} className="underline-offset-3 hover:underline">
            {contact.email}
          </a>
        ),
        Phone: contact.phone && <span className="num">{contact.phone}</span>,
      }}
      addedBy={contact.added_by_name}
      changedBy={contact.changed_by_name}
      onEdit={() => setOpen('edit')}
      onDelete={() => setOpen('delete')}
      aside={<LinkedDeals deals={contact.deals} onAdd={() => setOpen('deal')} />}
    >
      <Timeline kind="contacts" id={id} />
      {open === 'edit' && <ContactForm contact={contact} onClose={close} />}
      {open === 'deal' && (
        <DealForm start={{ contact_id: id, organization_id: contact.organization_id }} onClose={close} />
      )}
      {open === 'delete' && (
        <DeleteDialog
          kind="contacts"
          id={id}
          name={contact.name}
          consequences={contactConsequences(contact)}
          onClose={close}
          onDeleted={() => navigate(TABLE.to, { replace: true })}
        />
      )}
    </RecordPage>
  )
}
