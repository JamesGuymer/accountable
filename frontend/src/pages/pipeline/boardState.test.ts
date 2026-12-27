import { expect, test } from 'vitest'
import type { DealRow, Move, Stage } from '../../api/types'
import { aDeal } from '../../testTools'
import { applyMove, beforeId, columnsOf, totals } from './boardState'

const TODAY = '2026-12-26'

const deals = [
  aDeal({ id: 1, stage: 'new', position: 0 }),
  aDeal({ id: 2, stage: 'new', position: 1 }),
  aDeal({ id: 3, stage: 'new', position: 2 }),
  aDeal({ id: 4, stage: 'proposal', position: 0, probability: 60 }),
  aDeal({ id: 5, stage: 'proposal', position: 1, probability: 50 }),
]
const ids = (rows: DealRow[], stage: Stage) => columnsOf(rows, TODAY)[stage].map((deal) => deal.id)
const after = (...moves: Move[]) => moves.reduce((rows, move) => applyMove(rows, move, TODAY), deals)
const deal = (rows: DealRow[], id: number) => rows.find((row) => row.id === id)!

test('each column holds its stage in order of position', () => {
  const columns = columnsOf([...deals].reverse(), TODAY)
  expect(Object.keys(columns)).toEqual(['new', 'qualified', 'proposal', 'negotiation', 'won', 'lost'])
  expect(columns.new.map((row) => row.id)).toEqual([1, 2, 3])
  expect(columns.qualified).toEqual([])
})

test('Won and Lost show 30 days, counting today', () => {
  const closed = (id: number, stage: Stage, closed_on: string) => aDeal({ id, stage, closed_on, position: id })
  const rows = [
    closed(1, 'won', '2026-12-26'),
    closed(2, 'won', '2026-11-27'),
    closed(3, 'won', '2026-11-26'),
    closed(4, 'lost', '2026-11-27'),
    closed(5, 'lost', '2026-11-26'),
  ]
  expect(ids(rows, 'won')).toEqual([1, 2])
  expect(ids(rows, 'lost')).toEqual([4])
})

test.each([
  ['new', 10, null],
  ['qualified', 25, null],
  ['proposal', 50, null],
  ['negotiation', 75, null],
  ['won', 100, TODAY],
  ['lost', 0, TODAY],
] as const)('a move to %s sets a probability of %i', (stage, probability, closed_on) => {
  const start = aDeal({ id: 9, stage: stage === 'new' ? 'lost' : 'new', probability: 33, closed_on: '2026-12-01' })
  expect(applyMove([start], { id: 9, stage, before_id: null }, TODAY)[0]).toMatchObject({
    stage,
    probability,
    closed_on,
  })
})

test('a move changes the figures of both columns', () => {
  const columns = columnsOf(after({ id: 1, stage: 'proposal', before_id: 4 }), TODAY)
  expect(totals(columns.new)).toEqual({ count: 2, value: 2000, expected: 200 })
  expect(totals(columns.proposal)).toEqual({ count: 3, value: 3000, expected: 1600 })
})

test('a card goes above the one it names, or to the end', () => {
  expect(ids(after({ id: 1, stage: 'proposal', before_id: 4 }), 'proposal')).toEqual([1, 4, 5])
  expect(ids(after({ id: 1, stage: 'proposal', before_id: 5 }), 'proposal')).toEqual([4, 1, 5])
  expect(ids(after({ id: 1, stage: 'proposal', before_id: null }), 'proposal')).toEqual([4, 5, 1])
  expect(ids(after({ id: 1, stage: 'qualified', before_id: null }), 'qualified')).toEqual([1])
})

test('a move within a column keeps the probability', () => {
  const rows = after({ id: 4, stage: 'proposal', before_id: null })
  expect(ids(rows, 'proposal')).toEqual([5, 4])
  expect(deal(rows, 4).probability).toBe(60)
})

test('the same move twice gives the same result as once', () => {
  const move: Move = { id: 1, stage: 'won', before_id: null }
  expect(after(move, move)).toEqual(after(move))
  const within: Move = { id: 3, stage: 'new', before_id: 1 }
  expect(after(within, within)).toEqual(after(within))
})

test('two pending moves are applied one after the other', () => {
  const rows = after({ id: 1, stage: 'proposal', before_id: 4 }, { id: 2, stage: 'proposal', before_id: 1 })
  expect(ids(rows, 'proposal')).toEqual([2, 1, 4, 5])
  expect(ids(rows, 'new')).toEqual([3])
})

test('the card below is the next one, or null at the end', () => {
  expect(beforeId([7, 8, 9], 8)).toBe(9)
  expect(beforeId([7, 8, 9], 9)).toBeNull()
})
