import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useDeal } from '../../api/queries'
import { LateBadge, StageBadge } from '../../components/Badge'
import { dealConsequences, DeleteDialog } from '../../components/DeleteDialog'
import { isGone, LoadState } from '../../components/LoadState'
import { RecordLink } from '../../components/RecordLink'
import { RecordPage } from '../../components/RecordPage'
import { Timeline } from '../../components/Timeline'
import { closeDate, fullDate, isLate } from '../../lib/dates'
import { money } from '../../lib/money'
import { useRecordId } from '../../lib/useRecordId'
import { DealForm } from './DealForm'

const TABLE = { to: '/deals', name: 'deals' }

export function DealPage() {
  const id = useRecordId()
  const { data: deal, error, refetch } = useDeal(id)
  const [open, setOpen] = useState<'edit' | 'delete'>()
  const navigate = useNavigate()
  if (!deal || isGone(error)) return <LoadState error={error} onRetry={refetch} back={TABLE} />
  const close = () => setOpen(undefined)
  const day = closeDate(deal)
  return (
    <RecordPage
      name={deal.name}
      badge={
        <>
          <StageBadge stage={deal.stage} />
          {isLate(deal) && <LateBadge />}
        </>
      }
      details={{
        Value: <span className="num">{money(deal.value)}</span>,
        'Probability of close': <span className="num">{deal.probability}%</span>,
        'Close date': day && <span className="num">{fullDate(day)}</span>,
        Organization: deal.organization_id && (
          <RecordLink kind="organizations" id={deal.organization_id} name={deal.organization_name} />
        ),
        'Main contact': deal.contact_id && <RecordLink kind="contacts" id={deal.contact_id} name={deal.contact_name} />,
      }}
      addedBy={deal.added_by_name}
      changedBy={deal.changed_by_name}
      onEdit={() => setOpen('edit')}
      onDelete={() => setOpen('delete')}
    >
      <Timeline kind="deals" id={id} />
      {open === 'edit' && <DealForm deal={deal} onClose={close} />}
      {open === 'delete' && (
        <DeleteDialog
          kind="deals"
          id={id}
          name={deal.name}
          consequences={dealConsequences(deal)}
          onClose={close}
          onDeleted={() => navigate(TABLE.to, { replace: true })}
        />
      )}
    </RecordPage>
  )
}
