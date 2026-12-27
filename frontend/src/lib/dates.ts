import type { DealRow } from '../api/types'
import { isOpen } from './stages'

const DAY = 24 * 60 * 60 * 1000

/** Midnight at the start of a plain date, in local time. */
const localDay = (day: string) => new Date(`${day}T00:00`)

/** The date on this computer, such as "2026-12-26". Plain dates are compared as text. */
export function today(now = new Date()) {
  const [month, date] = [now.getMonth() + 1, now.getDate()].map((part) => String(part).padStart(2, '0'))
  return `${now.getFullYear()}-${month}-${date}`
}

export const addDays = (day: string, count: number) =>
  new Date(Date.parse(day) + count * DAY).toISOString().slice(0, 10)

/** "Dec 26" */
export const shortDate = (day: string) =>
  localDay(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })

/** "Dec 26, 2026" */
export const fullDate = (day: string) =>
  localDay(day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })

/** "Dec 26, 2026, 2:30 PM", in local time */
export const fullMoment = (moment: string) =>
  new Date(moment).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })

/** "2:30 PM", in local time */
export const shortTime = (moment: string) =>
  new Date(moment).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })

/** "Saturday, December 26" */
export const longDay = (day: string) =>
  localDay(day).toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })

/** "Dec" for "2026-12" */
export const shortMonth = (month: string) =>
  localDay(`${month}-01`).toLocaleDateString('en-US', { month: 'short' })

/** A moment as a date and time field takes it, such as "2026-12-26T14:30" */
export function momentField(moment: string) {
  const at = new Date(moment)
  return `${today(at)}T${at.toTimeString().slice(0, 5)}`
}

/** The one close date the app shows for a deal. */
export const closeDate = (deal: Pick<DealRow, 'stage' | 'expected_close_on' | 'closed_on'>) =>
  isOpen(deal.stage) ? deal.expected_close_on : deal.closed_on

export const isLate = (deal: Pick<DealRow, 'stage' | 'expected_close_on'>, now = today()) =>
  isOpen(deal.stage) && deal.expected_close_on !== null && deal.expected_close_on < now

/** "3 days overdue", "Today" or "Jan 4" for a follow-up. */
export function dueLabel(day: string, now = today()) {
  if (day === now) return 'Today'
  if (day > now) return shortDate(day)
  const days = (Date.parse(now) - Date.parse(day)) / DAY
  return `${days} ${days === 1 ? 'day' : 'days'} overdue`
}
