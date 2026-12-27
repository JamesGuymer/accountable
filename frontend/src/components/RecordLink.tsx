import { Link } from 'react-router'

type Props = {
  kind: 'organizations' | 'contacts' | 'deals'
  id: number | null
  name: string | null
  className?: string
}

/** A record's name, which opens its page. Shows nothing when there is no record. */
export const RecordLink = ({ kind, id, name, className = '' }: Props) =>
  id && (
    <Link to={`/${kind}/${id}`} className={`underline-offset-3 hover:underline ${className}`}>
      {name}
    </Link>
  )
