import { expect, test } from 'vitest'
import { compactMoney, expectedRevenue, money } from './money'

test('money in full', () => {
  expect(money(48000)).toBe('$48,000')
  expect(money(950)).toBe('$950')
  expect(money(0)).toBe('$0')
})

test('money on a chart', () => {
  expect(compactMoney(0)).toBe('$0')
  expect(compactMoney(950)).toBe('$950')
  expect(compactMoney(48000)).toBe('$48k')
  expect(compactMoney(999_499)).toBe('$999k')
  expect(compactMoney(999_600)).toBe('$1.00M')
  expect(compactMoney(2_262_100)).toBe('$2.26M')
})

test('expected revenue is value times probability, rounded once with halves up', () => {
  expect(expectedRevenue([])).toBe(0)
  expect(expectedRevenue([{ value: 48000, probability: 50 }])).toBe(24000)
  expect(expectedRevenue([{ value: 10, probability: 25 }])).toBe(3)
  expect(expectedRevenue([{ value: 14, probability: 25 }])).toBe(4)
  expect(expectedRevenue([{ value: 1, probability: 49 }])).toBe(0)
  expect(
    expectedRevenue([
      { value: 10, probability: 25 },
      { value: 10, probability: 25 },
    ]),
  ).toBe(5)
})
