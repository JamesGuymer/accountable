import { useState } from 'react'
import { IN_DIALOG, useSave } from '../../api/mutations'
import { useOrganizations } from '../../api/queries'
import type { ContactRow, Status } from '../../api/types'
import { Field, orNull } from '../../components/Field'
import { FormDialog } from '../../components/FormDialog'
import { RecordSelectField, SelectField } from '../../components/SelectField'
import { changes } from '../../lib/changes'
import { label } from '../../lib/stages'

export const STATUSES: Status[] = ['lead', 'qualified', 'customer']

/** `organizationId` is chosen already when adding a contact from an organization's page. */
type Props = { contact?: ContactRow; organizationId?: number; onClose: () => void }

export function ContactForm({ contact: latest, organizationId, onClose }: Props) {
  // The page behind may load the record again, so the form keeps the one it was opened with.
  const [contact] = useState(latest)
  const save = useSave('contacts', IN_DIALOG)
  const organizations = useOrganizations().data ?? []
  const [name, setName] = useState(contact?.name ?? '')
  const [status, setStatus] = useState<Status>(contact?.status ?? 'lead')
  const [email, setEmail] = useState(contact?.email ?? '')
  const [phone, setPhone] = useState(contact?.phone ?? '')
  const [jobTitle, setJobTitle] = useState(contact?.job_title ?? '')
  const [organization, setOrganization] = useState(contact?.organization_id ?? organizationId ?? null)
  const fields = {
    name,
    status,
    email: orNull(email),
    phone: orNull(phone),
    job_title: orNull(jobTitle),
    organization_id: organization,
  }
  return (
    <FormDialog
      title={contact ? 'Edit contact' : 'Add contact'}
      submitLabel={contact ? 'Save' : 'Add contact'}
      save={save}
      onSubmit={() => save.mutate({ id: contact?.id, fields: changes(contact, fields) }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <Field label="Name" value={name} onChange={setName} required />
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          label="Status"
          value={status}
          options={STATUSES.map((value) => ({ value, label: label(value) }))}
          onChange={setStatus}
        />
        <Field label="Job title" value={jobTitle} onChange={setJobTitle} />
        <Field label="Email" type="email" value={email} onChange={setEmail} />
        <Field label="Phone" type="tel" value={phone} onChange={setPhone} />
      </div>
      <RecordSelectField
        label="Organization"
        none="No organization"
        records={organizations}
        value={organization}
        onChange={setOrganization}
      />
    </FormDialog>
  )
}
