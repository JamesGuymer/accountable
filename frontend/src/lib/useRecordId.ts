import { useParams } from 'react-router'

/** The id in a record's address. One that isn't a whole number, or is too large, becomes 0, which no record has. */
export function useRecordId() {
  const id = Number(useParams().id)
  return Number.isSafeInteger(id) ? id : 0
}
