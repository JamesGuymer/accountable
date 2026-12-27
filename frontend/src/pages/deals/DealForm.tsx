import { useState } from 'react'
import { IN_DIALOG, useSave } from '../../api/mutations'
import { useContacts, useOrganizations } from '../../api/queries'
import type { DealRow, Stage } from '../../api/types'
import { Field, orNull } from '../../components/Field'
import { FormDialog } from '../../components/FormDialog'
import { RecordSelectField, SelectField } from '../../components/SelectField'
import { today } from '../../lib/dates'
import { isOpen, label, PROBABILITY, STAGES } from '../../lib/stages'

/** `start` holds what is chosen already when adding a deal from a column of the board or a record's page. */
type Props = {
  deal?: DealRow
  start?: Partial<Pick<DealRow, 'stage' | 'organization_id' | 'contact_id'>>
  onClose: () => void
}

const LARGEST = 1_000_000_000

export function DealForm({ deal, start, onClose }: Props) {
  const save = useSave('deals', IN_DIALOG)
  const organizations = useOrganizations().data ?? []
  const contacts = useContacts().data ?? []
  const first = deal ?? { stage: 'new' as Stage, organization_id: null, contact_id: null, ...start }
  const [name, setName] = useState(deal?.name ?? '')
  const [value, setValue] = useState(String(deal?.value ?? ''))
  const [stage, setStage] = useState(first.stage)
  const [probability, setProbability] = useState(String(deal?.probability ?? PROBABILITY[first.stage]))
  const [contact, setContact] = useState(first.contact_id)
  const [organization, setOrganization] = useState(first.organization_id)
  const [expected, setExpected] = useState(deal?.expected_close_on ?? '')
  const [closed, setClosed] = useState(deal?.closed_on ?? today())

  /** Going back to the deal's own stage brings back its probability and closing date. */
  const chooseStage = (next: Stage) => {
    setStage(next)
    setProbability(String(next === deal?.stage ? deal.probability : PROBABILITY[next]))
    setClosed((next === deal?.stage && deal.closed_on) || today())
  }
  const chooseContact = (id: number | null) => {
    setContact(id)
    if (organization === null) setOrganization(contacts.find((one) => one.id === id)?.organization_id ?? null)
  }
  // The expected date of a closed deal is left as it was, so that reopening it brings it back.
  const closeDate = isOpen(stage) ? { expected_close_on: orNull(expected) } : { closed_on: closed }
  const fields = {
    name,
    value: Number(value),
    stage,
    probability: Number(probability),
    organization_id: organization,
    contact_id: contact,
    ...closeDate,
  }
  return (
    <FormDialog
      title={deal ? 'Edit deal' : 'Add deal'}
      submitLabel={deal ? 'Save' : 'Add deal'}
      save={save}
      onSubmit={() => save.mutate({ id: deal?.id, fields }, { onSuccess: onClose })}
      onClose={onClose}
    >
      <Field label="Name" value={name} onChange={setName} required />
      <div className="grid grid-cols-2 gap-4">
        <Field label="Value (US dollars)" type="number" min={0} max={LARGEST} step={1} value={value} onChange={setValue} required />
        <SelectField
          label="Stage"
          value={stage}
          options={STAGES.map((one) => ({ value: one, label: label(one) }))}
          onChange={chooseStage}
        />
        <Field
          label="Probability of close (%)"
          type="number"
          min={0}
          max={100}
          step={1}
          value={probability}
          onChange={setProbability}
          disabled={!isOpen(stage)}
          required
        />
        {isOpen(stage) ? (
          <Field label="Expected close date" type="date" value={expected} onChange={setExpected} />
        ) : (
          <Field label="Closing date" type="date" max={today()} value={closed} onChange={setClosed} required />
        )}
      </div>
      <RecordSelectField label="Main contact" none="No contact" records={contacts} value={contact} onChange={chooseContact} />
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
