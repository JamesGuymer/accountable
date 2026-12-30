import { Fragment } from 'react'

/**
 * Who added or changed something. The sample data was added by nobody, and says so in place of a name. An email can
 * wrap after its @, so a narrow column doesn't split a word of it.
 */
export function PersonName({ name }: { name: string | null }) {
  if (name === null) return <span className="font-normal whitespace-nowrap text-muted">Sample data</span>
  return name.split('@').map((part, place) => (
    <Fragment key={place}>
      {place > 0 && '@'}
      {place > 0 && <wbr />}
      {part}
    </Fragment>
  ))
}
