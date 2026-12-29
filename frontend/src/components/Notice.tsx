import { useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { useEffect, useState } from 'react'

/** Says that a change made outside a dialog, such as a dragged card, couldn't be saved. The next change clears it. */
export function Notice() {
  const saves = useQueryClient().getMutationCache()
  const [error, setError] = useState<Error | null>(null)
  useEffect(
    () =>
      saves.subscribe((event) => {
        if (event.type !== 'updated') return
        if (event.action.type === 'pending') setError(null)
        if (event.action.type === 'error' && !event.mutation.meta?.inDialog) setError(event.action.error as Error)
      }),
    [saves],
  )
  if (!error) return null
  return (
    <div
      role="alert"
      className="fixed bottom-6 left-1/2 z-20 flex -translate-x-1/2 items-start gap-3 rounded-xl bg-ink py-3 pr-3 pl-4 text-on-ink"
    >
      <div>
        <p className="font-semibold">That change couldn't be saved, so you're seeing the last saved data.</p>
        <p>{error.message}</p>
      </div>
      <button
        type="button"
        aria-label="Dismiss"
        onClick={() => setError(null)}
        className="rounded-md p-1 hover:bg-on-ink/15"
      >
        <X size={16} aria-hidden />
      </button>
    </div>
  )
}
