import { expect, test } from 'vitest'
import { aDeal } from '../testTools'
import {
  addDays,
  closeDate,
  dueLabel,
  fullDate,
  fullMoment,
  isLate,
  longDay,
  momentField,
  shortDate,
  shortMonth,
  shortTime,
  today,
} from './dates'

const TODAY = '2026-12-26'

test('the tests run in New York', () => {
  expect(new Date('2026-12-26').getDate()).toBe(25)
})

test('a plain date stays the same day in New York', () => {
  expect(shortDate('2026-12-26')).toBe('Dec 26')
  expect(fullDate('2026-12-26')).toBe('Dec 26, 2026')
})

test('today is the local date, late in the evening too', () => {
  expect(today(new Date('2026-12-26T23:30:00-05:00'))).toBe('2026-12-26')
})

test('days are added across months, years and leap days', () => {
  expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
  expect(addDays('2028-03-01', -1)).toBe('2028-02-29')
  expect(addDays('2026-03-08', 1)).toBe('2026-03-09')
})

test('an open deal is late from the day after its expected close date', () => {
  expect(isLate(aDeal({ expected_close_on: '2026-12-25' }), TODAY)).toBe(true)
  expect(isLate(aDeal({ expected_close_on: '2026-12-26' }), TODAY)).toBe(false)
  expect(isLate(aDeal({ expected_close_on: null }), TODAY)).toBe(false)
})

test('a closed deal is never late', () => {
  const dates = { expected_close_on: '2026-12-01', closed_on: '2026-12-20' }
  expect(isLate(aDeal({ stage: 'won', ...dates }), TODAY)).toBe(false)
  expect(isLate(aDeal({ stage: 'lost', ...dates }), TODAY)).toBe(false)
})

test('follow-ups say how overdue they are, then today, then the date', () => {
  expect(dueLabel('2026-12-23', TODAY)).toBe('3 days overdue')
  expect(dueLabel('2026-12-25', TODAY)).toBe('1 day overdue')
  expect(dueLabel('2026-12-26', TODAY)).toBe('Today')
  expect(dueLabel('2027-01-04', TODAY)).toBe('Jan 4')
})

test('the close date is the expected one while open and the closing one once closed', () => {
  const dates = { expected_close_on: '2027-01-12', closed_on: '2026-12-20' }
  expect(closeDate(aDeal({ stage: 'proposal', ...dates, closed_on: null }))).toBe('2027-01-12')
  expect(closeDate(aDeal({ stage: 'won', ...dates }))).toBe('2026-12-20')
  expect(closeDate(aDeal({ stage: 'lost', ...dates }))).toBe('2026-12-20')
})

test('a moment is shown in local time, with its date', () => {
  expect(fullMoment('2026-12-27T01:05:00Z')).toMatch(/^Dec 26, 2026, 8:05\sPM$/)
})

test('a moment fills a date and time field in local time', () => {
  expect(momentField('2026-12-27T01:05:42Z')).toBe('2026-12-26T20:05')
})

test('the dashboard names days, times and months', () => {
  expect(longDay(TODAY)).toBe('Saturday, December 26')
  expect(shortTime('2026-12-27T01:05:00Z')).toMatch(/^8:05\sPM$/)
  expect(shortMonth('2026-12')).toBe('Dec')
})
