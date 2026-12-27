import type { ReactNode } from 'react'

/** Says that there's nothing here, with a way to add something. */
export const EmptyState = ({ text, children }: { text: string; children?: ReactNode }) => (
  <div className="grid justify-items-center gap-3 px-4 py-10 text-center">
    <p className="text-muted">{text}</p>
    {children}
  </div>
)
