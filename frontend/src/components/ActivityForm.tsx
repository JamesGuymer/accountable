import { useState } from 'react'
import { IN_DIALOG, useSave } from '../api/mutations'
import type { ActivityType, TimelineEntry } from '../api/types'
import { changes } from '../lib/changes'
import { momentField } from '../lib/dates'
import { label } from '../lib/stages'
import { Field, orNull, TextArea } from './Field'
import { FormDialog } from './FormDialog'
import { SelectField } from './SelectField'

const TYPES: ActivityType[] = ['note', 'call', 'email']

type Owner = { contact_id: number } | { deal_id: number }
type Props = { owner: Owner; activity?: TimelineEntry; onClose: () => void }

export function ActivityForm({ owner, activity, onClose }: Props) {
  const save = useSave('activities', IN_DIALOG)
  const [moment] = useState(activity?.moment ?? new Date().toISOString())
  const [type, setType] = useState<ActivityType>(activity?.type ?? 'note')
  const [description, setDescription] = useState(activity?.description ?? '')
  const [happened, setHappened] = useState(momentField(moment))
  const [followUp, setFollowUp] = useState(activity?.follow_up_on ?? '')
  const [done, setDone] = useState(activity?.done ?? false)

  const chooseFollowUp = (day: string) => {
    setFollowUp(day)
    if (!day) setDone(false)
  }
  const submit = () => {
    const fields = {
      type,
      description,
      // The field has no seconds, so a time that wasn't changed keeps its own.
      happened_at: happened === momentField(moment) ? moment : new Date(happened).toISOString(),
      follow_up_on: orNull(followUp),
      done,
    }
    const sent = activity ? changes({ ...activity, happened_at: moment }, fields) : { ...owner, ...fields }
    save.mutate({ id: activity?.id, fields: sent }, { onSuccess: onClose })
  }
  return (
    <FormDialog
      title={activity ? 'Edit activity' : 'Log activity'}
      submitLabel={activity ? 'Save' : 'Log activity'}
      save={save}
      onSubmit={submit}
      onClose={onClose}
    >
      <div className="grid grid-cols-2 gap-4">
        <SelectField
          label="Type"
          value={type}
          options={TYPES.map((value) => ({ value, label: label(value) }))}
          onChange={setType}
        />
        <Field label="When it happened" type="datetime-local" value={happened} onChange={setHappened} required />
      </div>
      <TextArea label="Description" value={description} onChange={setDescription} required />
      <div className="grid grid-cols-2 items-end gap-4">
        <Field label="Follow-up date" type="date" value={followUp} onChange={chooseFollowUp} />
        {followUp && (
          <label className="flex items-center gap-2 py-2 font-medium">
            <input
              type="checkbox"
              checked={done}
              onChange={(event) => setDone(event.target.checked)}
              className="size-[18px] accent-green"
            />
            Done
          </label>
        )}
      </div>
    </FormDialog>
  )
}
