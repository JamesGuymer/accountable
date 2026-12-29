import { AlertDialog } from 'radix-ui'
import { type Kind, useDialogBusy, useRemove } from '../api/mutations'
import type { ContactRow, DealRow, OrganizationRow, TimelineEntry } from '../api/types'
import { count } from '../lib/count'
import { ErrorMessage } from './FormDialog'

type Props = {
  kind: Kind
  id: number
  name: string
  consequences: string
  onClose: () => void
  onDeleted?: () => void
}

/** Asks before deleting, and says exactly what will happen to the linked records. */
export function DeleteDialog({ kind, id, name, consequences, onClose, onDeleted = onClose }: Props) {
  const remove = useRemove(kind)
  const isBusy = useDialogBusy()
  return (
    <AlertDialog.Root open onOpenChange={() => remove.isPending || onClose()}>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className="fixed inset-0 z-10 bg-shade/45" />
        <AlertDialog.Content className="dialog w-[460px]">
          <AlertDialog.Title className="text-xl wrap-anywhere">Delete {name}?</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 mb-6 text-[15px]">{consequences}</AlertDialog.Description>
          {remove.error && <ErrorMessage error={remove.error} />}
          <div className="mt-4 flex justify-end gap-2">
            <AlertDialog.Cancel className="btn-quiet" disabled={remove.isPending}>
              Cancel
            </AlertDialog.Cancel>
            <button
              type="button"
              className="btn-delete"
              disabled={remove.isPending}
              onClick={() => isBusy() || remove.mutate(id, { onSuccess: onDeleted })}
            >
              Delete
            </button>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  )
}

const sentences = (...parts: (string | false)[]) => parts.filter(Boolean).join(' ')

/** "3 contacts and 1 deal", leaving out whichever there are none of. */
const counts = (...parts: [number, string][]) =>
  parts
    .filter(([number]) => number)
    .map(([number, noun]) => count(number, noun))
    .join(' and ')

export function organizationConsequences({ contact_count, deal_count }: OrganizationRow) {
  const kept = counts([contact_count, 'contact'], [deal_count, 'deal'])
  return kept ? `Its ${kept} will stay, with no organization set.` : 'It has no contacts or deals.'
}

export function contactConsequences({ deal_count, activity_count }: ContactRow) {
  if (!deal_count && !activity_count) return 'They have no deals or activities.'
  return sentences(
    deal_count > 0 && `Their ${count(deal_count, 'deal')} will stay, with no main contact set.`,
    activity_count > 0 && `The ${count(activity_count, 'activity')} logged on them will be deleted too.`,
  )
}

export function dealConsequences({ activity_count, stage_change_count, organization_name, contact_name }: DealRow) {
  const deleted = counts([activity_count, 'activity'], [stage_change_count, 'stage change'])
  const kept = [organization_name && 'organization', contact_name && 'main contact'].filter(Boolean).join(' and ')
  return sentences(
    deleted ? `Its ${deleted} will be deleted too.` : 'It has no activities or stage changes.',
    kept !== '' && `Its ${kept} will stay.`,
  )
}

export const activityConsequences = ({ description, contact, deal }: TimelineEntry) =>
  `"${description}" will be deleted. ${(contact ?? deal)!.name} will stay.`
