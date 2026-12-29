import { Check, ChevronDown } from 'lucide-react'
import { Select } from 'radix-ui'
import { useId } from 'react'

type Option<Value extends string> = { value: Value; label: string }
type Props<Value extends string> = {
  label: string
  value: Value
  options: Option<Value>[]
  onChange: (value: Value) => void
}

export function SelectField<Value extends string>({ label, value, options, onChange }: Props<Value>) {
  const id = useId()
  return (
    <div className="field-label">
      <label htmlFor={id}>{label}</label>
      <Select.Root value={value} onValueChange={onChange}>
        <Select.Trigger id={id} className="field flex items-center justify-between gap-2 text-left">
          <span className="truncate">
            <Select.Value />
          </span>
          <ChevronDown size={16} aria-hidden className="shrink-0 text-muted" />
        </Select.Trigger>
        <Select.Portal>
          <Select.Content
            position="popper"
            sideOffset={4}
            className="z-30 max-h-72 w-(--radix-select-trigger-width) overflow-hidden rounded-xl bg-raised p-1 shadow-xl shadow-shade/25"
          >
            <Select.Viewport>
              {options.map((option) => (
                <Select.Item
                  key={option.value}
                  value={option.value}
                  className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 outline-none data-highlighted:bg-page"
                >
                  <Select.ItemText>{option.label}</Select.ItemText>
                  <Select.ItemIndicator>
                    <Check size={16} aria-hidden />
                  </Select.ItemIndicator>
                </Select.Item>
              ))}
            </Select.Viewport>
          </Select.Content>
        </Select.Portal>
      </Select.Root>
    </div>
  )
}

/** Radix's select can't hold an empty value, so this stands for no record. */
const NONE = 'none'

type RecordProps = {
  label: string
  none: string
  records: { id: number; name: string; organization_name?: string | null }[]
  value: number | null
  onChange: (id: number | null) => void
}

/** Chooses another record, or none. A contact is listed with their organization, as names can be the same. */
export function RecordSelectField({ label, none, records, value, onChange }: RecordProps) {
  const options = records
    .map((record) => ({
      value: String(record.id),
      label: [record.name, record.organization_name].filter(Boolean).join(', '),
    }))
    .sort((a, b) => a.label.localeCompare(b.label))
  return (
    <SelectField
      label={label}
      value={value === null ? NONE : String(value)}
      options={[{ value: NONE, label: none }, ...options]}
      onChange={(choice) => onChange(choice === NONE ? null : Number(choice))}
    />
  )
}
