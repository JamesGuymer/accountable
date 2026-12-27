import type { Linked } from '../../api/types'
import { RecordLink } from '../../components/RecordLink'

/** The contact or deal that something belongs to. */
export const OwnerLink = ({ contact, deal }: { contact: Linked | null; deal: Linked | null }) =>
  deal ? (
    <RecordLink kind="deals" id={deal.id} name={deal.name} />
  ) : (
    <RecordLink kind="contacts" id={contact!.id} name={contact!.name} />
  )
