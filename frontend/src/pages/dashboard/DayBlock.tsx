import { shortDate } from '../../lib/dates'

type Props = { day: string; number?: string; month?: string }

/** A date with its day large and its month below. */
export function DayBlock({ day, number = '', month = 'text-muted' }: Props) {
  const [name, date] = shortDate(day).split(' ')
  return (
    <p className="leading-none">
      <span className={`num block text-[30px] leading-none font-medium tracking-[-0.08em] ${number}`}>{date}</span>
      <span className={`mt-[5px] block text-xs leading-none ${month}`}>{name}</span>
    </p>
  )
}
