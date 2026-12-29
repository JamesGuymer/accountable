import type { Status } from '../../api/types'
import { label } from '../../lib/stages'
import { STATUSES } from './ContactForm'

export type StatusChoice = Status | 'all'

type Props = { value: StatusChoice; onChange: (value: StatusChoice) => void }

export const StatusFilter = ({ value, onChange }: Props) => (
  <fieldset className="flex rounded-[10px] bg-panel p-1">
    <legend className="sr-only">Status</legend>
    {(['all', ...STATUSES] as const).map((status) => (
      <label
        key={status}
        className="cursor-pointer rounded-[7px] px-3 py-1.5 font-medium text-muted hover:text-ink has-checked:bg-ink has-checked:text-on-ink has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-cerulean"
      >
        <input
          type="radio"
          name="status"
          checked={value === status}
          onChange={() => onChange(status)}
          className="sr-only"
        />
        {label(status)}
      </label>
    ))}
  </fieldset>
)
