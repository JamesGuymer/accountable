import { screen, within } from '@testing-library/react'
import { expect, test, vi } from 'vitest'
import type { DealRow } from '../api/types'
import { money } from '../lib/money'
import { label, STAGES } from '../lib/stages'
import { aDeal, show } from '../testTools'
import { type Column, RecordTable } from './RecordTable'

const COLUMNS: Column<DealRow>[] = [
  { heading: 'Name', sort: (deal) => deal.name, text: (deal) => deal.name },
  { heading: 'Organization', sort: (deal) => deal.organization_name, text: (deal) => deal.organization_name ?? '' },
  { heading: 'Stage', sort: (deal) => STAGES.indexOf(deal.stage), text: (deal) => label(deal.stage) },
  { heading: 'Value', sort: (deal) => deal.value, text: (deal) => money(deal.value) },
]

const DEALS = [
  aDeal({ id: 1, name: 'Solar', organization_name: null, stage: 'won', value: 48000 }),
  aDeal({ id: 2, name: 'audit', organization_name: 'Zenith', stage: 'new', value: 900 }),
  aDeal({ id: 3, name: 'Boiler', organization_name: 'Calloway', stage: 'negotiation', value: 7000 }),
  aDeal({ id: 4, name: 'Pump', organization_name: null, stage: 'lost', value: 0 }),
]

function showTable(rows: DealRow[] = DEALS) {
  const onAdd = vi.fn()
  const user = show(
    <RecordTable
      title="Deals"
      noun="deal"
      rows={rows}
      columns={COLUMNS}
      sortedBy="Name"
      onAdd={onAdd}
      onEdit={() => {}}
      onDelete={() => {}}
    />,
  )
  return { user, onAdd }
}

const names = () =>
  screen
    .getAllByRole('row')
    .slice(1)
    .map((row) => within(row).getAllByRole('cell')[0].textContent)
const search = () => screen.getByRole('searchbox', { name: 'Search deals' })
const heading = (name: string) => screen.getByRole('button', { name })

test('the search ignores case and looks in every column as it is shown', async () => {
  const { user } = showTable()
  for (const [text, found] of [
    ['SOL', ['Solar']],
    ['zen', ['audit']],
    ['negotiation', ['Boiler']],
    ['$48,000', ['Solar']],
    ['  calloway ', ['Boiler']],
  ] as const) {
    await user.clear(search())
    await user.type(search(), text)
    expect(names()).toEqual(found)
  }
})

test('a heading sorts up, then down, and never off', async () => {
  const { user } = showTable()
  expect(names()).toEqual(['audit', 'Boiler', 'Pump', 'Solar'])
  await user.click(heading('Value'))
  expect(names()).toEqual(['Pump', 'audit', 'Boiler', 'Solar'])
  expect(screen.getByRole('columnheader', { name: 'Value' })).toHaveAttribute('aria-sort', 'ascending')
  await user.click(heading('Value'))
  expect(names()).toEqual(['Solar', 'Boiler', 'audit', 'Pump'])
  expect(screen.getByRole('columnheader', { name: 'Value' })).toHaveAttribute('aria-sort', 'descending')
  await user.click(heading('Value'))
  expect(names()).toEqual(['Pump', 'audit', 'Boiler', 'Solar'])
})

test('blanks go last both ways', async () => {
  const { user } = showTable()
  await user.click(heading('Organization'))
  expect(names()).toEqual(['Boiler', 'audit', 'Solar', 'Pump'])
  await user.click(heading('Organization'))
  expect(names()).toEqual(['audit', 'Boiler', 'Solar', 'Pump'])
})

test('stages sort in pipeline order', async () => {
  const { user } = showTable()
  await user.click(heading('Stage'))
  expect(names()).toEqual(['audit', 'Boiler', 'Solar', 'Pump'])
})

test('an empty table says so and offers to add a record', async () => {
  const { user, onAdd } = showTable([])
  const empty = screen.getByText('No deals yet').parentElement!
  await user.click(within(empty).getByRole('button', { name: 'Add deal' }))
  expect(onAdd).toHaveBeenCalled()
})

test('a search with no matches says so and offers to clear it', async () => {
  const { user } = showTable()
  await user.type(search(), 'nothing like this')
  expect(screen.getByText('No matching deals')).toBeVisible()
  await user.click(screen.getByRole('button', { name: 'Clear search' }))
  expect(search()).toHaveValue('')
  expect(names()).toHaveLength(4)
})
