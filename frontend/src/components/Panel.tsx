import { type ReactNode, useId } from 'react'

/** `compact` leaves out the room for a button beside the title. */
type Props = { title: string; action?: ReactNode; compact?: boolean; children: ReactNode }

export function Panel({ title, action, compact = false, children }: Props) {
  const id = useId()
  return (
    <section aria-labelledby={id} className="panel">
      <div className={`flex justify-between gap-4 ${compact ? 'items-baseline' : 'min-h-9 items-center'}`}>
        <h2 id={id} className="text-base">
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  )
}
