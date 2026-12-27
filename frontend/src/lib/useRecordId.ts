import { useParams } from 'react-router'

/** The id in a record's address. One that isn't a number becomes 0, which no record has. */
export const useRecordId = () => Number(useParams().id) || 0
