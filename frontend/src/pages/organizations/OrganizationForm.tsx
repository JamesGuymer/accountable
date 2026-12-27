import { useState } from 'react'
import { IN_DIALOG, useSave } from '../../api/mutations'
import type { OrganizationRow } from '../../api/types'
import { Field, orNull, TextArea } from '../../components/Field'
import { FormDialog } from '../../components/FormDialog'

type Props = { organization?: OrganizationRow; onClose: () => void }

export function OrganizationForm({ organization, onClose }: Props) {
  const save = useSave('organizations', IN_DIALOG)
  const [name, setName] = useState(organization?.name ?? '')
  const [website, setWebsite] = useState(organization?.website ?? '')
  const [industry, setIndustry] = useState(organization?.industry ?? '')
  const [notes, setNotes] = useState(organization?.notes ?? '')
  const fields = { name, website: orNull(website), industry: orNull(industry), notes: orNull(notes) }
  return (
    <FormDialog
      title={organization ? 'Edit organization' : 'Add organization'}
      submitLabel={organization ? 'Save' : 'Add organization'}
      save={save}
      onSubmit={() => save.mutate({ id: organization?.id, fields }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <Field label="Name" value={name} onChange={setName} required />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Website" value={website} onChange={setWebsite} />
        <Field label="Industry" value={industry} onChange={setIndustry} />
      </div>
      <TextArea label="Notes" value={notes} onChange={setNotes} />
    </FormDialog>
  )
}
