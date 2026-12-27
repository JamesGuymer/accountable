import { useMutation, useMutationState, useQueryClient } from '@tanstack/react-query'
import { request } from './client'
import type { Move } from './types'

export type Kind = 'organizations' | 'contacts' | 'deals' | 'activities'

/** Marks a save whose failure is shown in its own dialog, so `Notice` leaves it alone. */
export const IN_DIALOG = { inDialog: true }

/** Whether a dialog's save has started. A second click can arrive before the button is disabled, so this looks it up. */
export function useDialogBusy() {
  const client = useQueryClient()
  return () => client.isMutating({ predicate: ({ meta }) => meta === IN_DIALOG }) > 0
}

/** Loads everything on screen again. A deleted record is left out, as its own page may still be open. */
function useReload() {
  const client = useQueryClient()
  return (deleted?: { kind: Kind; id: number }) =>
    client.invalidateQueries({
      predicate: ({ queryKey }) => !deleted || queryKey[0] !== deleted.kind || queryKey[1] !== deleted.id,
    })
}

type Save = { id?: number; fields: object }

/** Adds a record, or edits the one with the given id. The save is pending until the new data is in. */
export function useSave(kind: Kind, meta?: Record<string, unknown>) {
  const reload = useReload()
  return useMutation({
    mutationFn: ({ id, fields }: Save) =>
      id ? request(`/${kind}/${id}`, 'PATCH', fields) : request(`/${kind}`, 'POST', fields),
    onSuccess: () => reload(),
    onError: () => void reload(),
    meta,
  })
}

export function useRemove(kind: Kind) {
  const reload = useReload()
  return useMutation({
    mutationFn: (id: number) => request(`/${kind}/${id}`, 'DELETE'),
    onSuccess: (_, id) => reload({ kind, id }),
    onError: () => void reload(),
    meta: IN_DIALOG,
  })
}

const MOVE = ['move']

/** Saves a card's new place on the board. */
export function useMoveDeal() {
  const reload = useReload()
  return useMutation({
    mutationKey: MOVE,
    mutationFn: ({ id, ...place }: Move) => request(`/deals/${id}/move`, 'POST', place),
    onSuccess: () => reload(),
    onError: () => void reload(),
  })
}

/** The moves that aren't saved yet, in order. The board shows them on top of the saved deals. */
export const usePendingMoves = () =>
  useMutationState({
    filters: { mutationKey: MOVE, status: 'pending' },
    select: (mutation) => mutation.state.variables as Move,
  })
