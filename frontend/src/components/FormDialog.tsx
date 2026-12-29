import { Dialog } from 'radix-ui'
import type { ReactNode } from 'react'
import { useDialogBusy } from '../api/mutations'

type Props = {
  title: string
  submitLabel: string
  save: { isPending: boolean; error: Error | null }
  onSubmit: () => void
  onClose: () => void
  children: ReactNode
}

/** A form in a dialog. Clicking outside does nothing, so typing isn't lost, and a failed save says why. */
export function FormDialog({ title, submitLabel, save, onSubmit, onClose, children }: Props) {
  const isBusy = useDialogBusy()
  return (
    <Dialog.Root open onOpenChange={() => save.isPending || onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-10 bg-shade/45" />
        <Dialog.Content
          aria-describedby={undefined}
          onInteractOutside={(event) => event.preventDefault()}
          className="dialog w-[540px]"
        >
          <Dialog.Title className="mb-5 text-xl">{title}</Dialog.Title>
          <form
            onSubmit={(event) => {
              event.preventDefault()
              if (!isBusy()) onSubmit()
            }}
            className="grid grid-cols-1 gap-4"
          >
            {children}
            {save.error && <ErrorMessage error={save.error} />}
            <div className="mt-2 flex justify-end gap-2">
              <Dialog.Close className="btn-quiet" disabled={save.isPending}>
                Cancel
              </Dialog.Close>
              <button type="submit" className="btn-main" disabled={save.isPending}>
                {submitLabel}
              </button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  )
}

export const ErrorMessage = ({ error }: { error: Error }) => (
  <p role="alert" className="rounded-lg bg-alert-tint px-3 py-2 font-medium text-alert-text">
    {error.message}
  </p>
)
