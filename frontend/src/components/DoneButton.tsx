import { Check } from 'lucide-react'
import { useSave } from '../api/mutations'

type Props = { id: number; done: boolean; ring?: string }

/** The circle that marks a follow-up done, or not done again. */
export function DoneButton({ id, done, ring = 'inset-ring-circle' }: Props) {
  const save = useSave('activities')
  const colors = done
    ? 'bg-green text-on-green'
    : `text-transparent inset-ring-2 hover:bg-green hover:text-on-green ${ring}`
  return (
    <button
      type="button"
      aria-label={done ? 'Mark not done' : 'Mark done'}
      title={done ? 'Mark not done' : 'Mark done'}
      disabled={save.isPending}
      onClick={() => save.mutate({ id, fields: { done: !done } })}
      className={`grid size-6 shrink-0 place-items-center rounded-full ${colors}`}
    >
      <Check size={14} strokeWidth={3} aria-hidden />
    </button>
  )
}
