import type { InputHTMLAttributes } from 'react'

type Props = Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> & {
  label: string
  value: string
  onChange: (value: string) => void
}

const NUMERIC = ['number', 'date', 'datetime-local']

/** Without a limit, a date field takes a year of six digits, which the API refuses. */
const LATEST: Record<string, string> = { date: '9999-12-31', 'datetime-local': '9999-12-31T23:59' }

/** A labelled input, checked by the browser. Required text needs more than spaces. */
export function Field({ label, onChange, required, type = 'text', ...input }: Props) {
  const text = required && type === 'text' ? { pattern: '.*\\S.*', title: `Enter a ${label.toLowerCase()}` } : {}
  return (
    <label className="field-label">
      {label}
      <input
        {...text}
        max={LATEST[type]}
        {...input}
        type={type}
        required={required}
        onChange={(event) => onChange(event.target.value)}
        className={`field ${NUMERIC.includes(type) ? 'num' : ''}`}
      />
    </label>
  )
}

type AreaProps = { label: string; value: string; onChange: (value: string) => void; required?: boolean }

/** A textarea has no pattern to check, so spaces alone are refused as they're typed. */
export const TextArea = ({ label, value, onChange, required }: AreaProps) => (
  <label className="field-label">
    {label}
    <textarea
      rows={3}
      value={value}
      required={required}
      onChange={({ target }) => {
        const blank = required && target.value && !target.value.trim()
        target.setCustomValidity(blank ? `Enter a ${label.toLowerCase()}` : '')
        onChange(target.value)
      }}
      className="field resize-y"
    />
  </label>
)

/** What a text field holds, with a blank as null. */
export const orNull = (text: string) => text.trim() || null
