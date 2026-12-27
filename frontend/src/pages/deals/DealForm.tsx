import { useState } from 'react'
import { IN_DIALOG, useSave } from '../../api/mutations'
import { useContacts, useOrganizations } from '../../api/queries'
import type { DealRow, Stage } from '../../api/types'
import { Field, orNull } from '../../components/Field'
import { FormDialog } from '../../components/FormDialog'
import { RecordSelectField, SelectField } from '../../components/SelectField'
import { changes } from '../../lib/changes'
import { today } from '../../lib/dates'
import { isOpen, label, PROBABILITY, STAGES } from '../../lib/stages'

/** `start` holds what is chosen already when adding a deal from a column of the board or a record's page. */
type Props = {
  deal?: DealRow
  start?: Partial<Pick<DealRow, 'stage' | 'organization_id' | 'contact_id'>>
  onClose: () => void
}

const LARGEST = 1_000_000_000

const NEW = {
  name: '',
  value: '',
  stage: 'new' as Stage,
  organization_id: null,
  contact_id: null,
  expected_close_on: null,
  closed_on: null,
}

export function DealForm({ deal: latest, start, onClose }: Props) {
  // The page behind may load the record again, so the form keeps the one it was opened with.
  const [deal] = useState(latest)
  const save = useSave('deals', IN_DIALOG)
  const organizations = useOrganizations().data ?? []
  const contacts = useContacts().data ?? []
  const first = deal ?? { ...NEW, ...start }
  const [name, setName] = useState(first.name)
  const [value, setValue] = useState(String(first.value))
  const [stage, setStage] = useState(first.stage)
  const [probability, setProbability] = useState(String(deal?.probability ?? PROBABILITY[first.stage]))
  const [contact, setContact] = useState(first.contact_id)
  const [organization, setOrganization] = useState(first.organization_id)
  // An organization that came from the contact follows a change of contact. One that was chosen doesn't.
  const [isFilledIn, setIsFilledIn] = useState(Boolean(start?.contact_id))
  const [expected, setExpected] = useState(first.expected_close_on ?? '')
  const [closed, setClosed] = useState(first.closed_on ?? today())

  /** Going back to the deal's own stage brings back its probability and closing date. */
  const chooseStage = (next: Stage) => {
    setStage(next)
    setProbability(String(next === deal?.stage ? deal.probability : PROBABILITY[next]))
    setClosed((next === deal?.stage && deal.closed_on) || today())
  }
  const chooseContact = (id: number | null) => {
    setContact(id)
    if (organization !== null && !isFilledIn) return
    setOrganization(contacts.find((one) => one.id === id)?.organization_id ?? null)
    setIsFilledIn(true)
  }
  const chooseOrganization = (id: number | null) => {
    setOrganization(id)
    setIsFilledIn(false)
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
  // A new stage brings its own probability and closing date, so the ones shown here are always sent with it.
  const withStage = stage !== deal?.stage && { probability: fields.probability, ...closeDate }
  return (
    <FormDialog
      title={deal ? 'Edit deal' : 'Add deal'}
      submitLabel={deal ? 'Save' : 'Add deal'}
      save={save}
      onSubmit={() =>
        save.mutate({ id: deal?.id, fields: { ...changes(deal, fields), ...withStage } }, { onSuccess: onClose })
      }
      onClose={onClose}
    >
      <Field label="Name" value={name} onChange={setName} required />
      <div className="grid grid-cols-2 gap-4">
        <Field
          label="Value (US dollars)"
          type="number"
          min={0}
          max={LARGEST}
          step={1}
          value={value}
          onChange={setValue}
          required
        />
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
      <RecordSelectField
        label="Main contact"
        none="No contact"
        records={contacts}
        value={contact}
        onChange={chooseContact}
      />
      <RecordSelectField
        label="Organization"
        none="No organization"
        records={organizations}
        value={organization}
        onChange={chooseOrganization}
      />
    </FormDialog>
  )
}
