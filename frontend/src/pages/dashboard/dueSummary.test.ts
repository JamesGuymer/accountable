import { expect, test } from 'vitest'
import { dueSummary } from './dueSummary'

const TODAY = '2026-12-26'
const summary = (overdue: number, today: number, later = 0) =>
  dueSummary(
    [
      ...Array(overdue).fill('2026-12-25'),
      ...Array(today).fill(TODAY),
      ...Array(later).fill('2026-12-27'),
    ],
    TODAY,
  )

test.each([
  [3, 1, 'Three follow-ups are overdue and one is due today.'],
  [1, 2, 'One follow-up is overdue and two are due today.'],
  [2, 0, 'Two follow-ups are overdue.'],
  [1, 0, 'One follow-up is overdue.'],
  [0, 1, 'One follow-up is due today.'],
  [0, 9, 'Nine follow-ups are due today.'],
  [12, 10, '12 follow-ups are overdue and 10 are due today.'],
])('%i overdue and %i due today', (overdue, today, text) => {
  expect(summary(overdue, today)).toBe(text)
})

test('nothing overdue or due today', () => {
  expect(summary(0, 0, 4)).toBe('No follow-ups are overdue or due today.')
})
