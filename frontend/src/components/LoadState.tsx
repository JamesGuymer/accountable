import { Link } from 'react-router'
import { ApiError } from '../api/client'

type Props = { error: Error | null; onRetry: () => void; back?: { to: string; name: string } }

/** Whether a record is gone, which hides its page even if it was loaded before. */
export const isGone = (error: Error | null) => error instanceof ApiError && error.status === 404

/** Stands in for a page until its data is in, or says why it can't be shown. */
export function LoadState({ error, onRetry, back }: Props) {
  if (!error) return <p className="py-10 text-muted">Loading</p>
  return (
    <div role="alert" className="panel grid justify-items-start gap-4">
      <p className="text-[15px] font-medium">{error.message}</p>
      {isGone(error) && back ? (
        <Link to={back.to} className="btn-main">
          Back to {back.name}
        </Link>
      ) : (
        <button type="button" onClick={onRetry} className="btn-main">
          Try again
        </button>
      )}
    </div>
  )
}
