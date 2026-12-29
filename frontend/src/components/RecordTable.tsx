import {
  columnFilteringFeature,
  createFilteredRowModel,
  createSortedRowModel,
  globalFilteringFeature,
  rowSortingFeature,
  tableFeatures,
  useTable,
} from '@tanstack/react-table'
import { ArrowDown, ArrowUp, Pencil, Plus, Search, Trash2 } from 'lucide-react'
import { type ReactNode, useMemo } from 'react'
import { EmptyState } from './EmptyState'

/** `text` is what the screen shows, and what the search looks in. `sort` is null for a blank, which goes last. */
export type Column<Row> = {
  heading: string
  sort: (row: Row) => string | number | null
  text: (row: Row) => string
  cell?: (row: Row) => ReactNode
  numeric?: boolean
}

type Props<Row> = {
  title: string
  noun: string
  rows: Row[]
  columns: Column<Row>[]
  sortedBy: string
  descending?: boolean
  onAdd: () => void
  onEdit: (row: Row) => void
  onDelete: (row: Row) => void
  /** A filter of the page's own: its control, whether it hides any rows, and how to turn it off. */
  filter?: { control: ReactNode; active: boolean; clear: () => void }
}

const FEATURES = tableFeatures({
  rowSortingFeature,
  sortedRowModel: createSortedRowModel(),
  columnFilteringFeature,
  globalFilteringFeature,
  filteredRowModel: createFilteredRowModel(),
})

const compare = (a: string | number, b: string | number) =>
  typeof a === 'string' ? a.localeCompare(String(b), 'en', { numeric: true }) : a - Number(b)

/** A table of records with a search, sorting, and buttons to add, edit and delete. */
export function RecordTable<Row extends { id: number; name: string }>(props: Props<Row>) {
  const { title, noun, rows, columns, sortedBy, descending = false, filter } = props
  const definitions = useMemo(
    () =>
      columns.map((column) => ({
        id: column.heading,
        accessorFn: (row: Row) => column.sort(row) ?? undefined,
        sortUndefined: 'last' as const,
        sortFn: (a: { getValue: (id: string) => unknown }, b: { getValue: (id: string) => unknown }, id: string) =>
          compare(a.getValue(id) as string | number, b.getValue(id) as string | number),
      })),
    [columns],
  )
  const table = useTable({
    features: FEATURES,
    data: rows,
    columns: definitions,
    initialState: { sorting: [{ id: sortedBy, desc: descending }], globalFilter: '' },
    enableSortingRemoval: false,
    enableMultiSort: false,
    sortDescFirst: false,
    getColumnCanGlobalFilter: () => true,
    globalFilterFn: (row, heading, search: string) =>
      columns
        .find((column) => column.heading === heading)!
        .text(row.original)
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  })
  const search: string = table.state.globalFilter
  const shown = table.getRowModel().rows
  const add = (
    <button type="button" onClick={props.onAdd} className="btn-main">
      <Plus size={16} aria-hidden />
      Add {noun}
    </button>
  )

  return (
    <>
      <div className="mb-[22px] flex items-center gap-3">
        <h1 className="page-title mr-auto">{title}</h1>
        {filter?.control}
        <label className="flex w-72 items-center gap-2 rounded-[10px] bg-panel px-3 text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cerulean">
          <Search size={16} aria-hidden />
          <input
            type="search"
            aria-label={`Search ${title.toLowerCase()}`}
            placeholder="Search"
            value={search}
            onChange={(event) => table.setGlobalFilter(event.target.value)}
            className="w-full py-2.5 text-ink outline-none placeholder:text-muted"
          />
        </label>
        {add}
      </div>
      <section className="panel px-2! py-2!">
        {shown.length > 0 ? (
          <table className="w-full border-separate border-spacing-0">
            <thead>
              <tr>
                {columns.map((column) => (
                  <Heading
                    key={column.heading}
                    column={column}
                    sorted={table.getColumn(column.heading)!.getIsSorted()}
                    onSort={() => table.getColumn(column.heading)!.toggleSorting()}
                  />
                ))}
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {shown.map(({ id, original: row }) => (
                <tr key={id} className="group even:bg-page/55 hover:bg-page">
                  {columns.map((column) => (
                    <td
                      key={column.heading}
                      className={`px-3.5 py-2.5 wrap-anywhere first:rounded-l-lg ${column.numeric ? 'num text-right whitespace-nowrap' : 'min-w-24'}`}
                    >
                      {column.cell ? column.cell(row) : column.text(row)}
                    </td>
                  ))}
                  <td className="rounded-r-lg py-1 pr-2 text-right whitespace-nowrap">
                    <button
                      type="button"
                      aria-label={`Edit ${row.name}`}
                      onClick={() => props.onEdit(row)}
                      className="btn-icon"
                    >
                      <Pencil size={15} aria-hidden />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${row.name}`}
                      onClick={() => props.onDelete(row)}
                      className="btn-icon hover:text-alert-text"
                    >
                      <Trash2 size={15} aria-hidden />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : rows.length === 0 && !filter?.active ? (
          <EmptyState text={`No ${title.toLowerCase()} yet`}>{add}</EmptyState>
        ) : (
          <EmptyState text={`No matching ${title.toLowerCase()}`}>
            <button
              type="button"
              className="btn-main"
              onClick={() => {
                table.setGlobalFilter('')
                filter?.clear()
              }}
            >
              Clear search
            </button>
          </EmptyState>
        )}
      </section>
    </>
  )
}

type HeadingProps<Row> = { column: Column<Row>; sorted: false | 'asc' | 'desc'; onSort: () => void }

function Heading<Row>({ column, sorted, onSort }: HeadingProps<Row>) {
  const Arrow = sorted === 'desc' ? ArrowDown : ArrowUp
  return (
    <th
      aria-sort={sorted ? (sorted === 'asc' ? 'ascending' : 'descending') : 'none'}
      className={`p-1 text-[13px] font-medium text-muted ${column.numeric ? 'text-right' : 'text-left'}`}
    >
      <button
        type="button"
        onClick={onSort}
        className={`inline-flex items-center gap-1 rounded-md whitespace-nowrap px-2.5 py-1.5 hover:bg-page ${column.numeric ? 'flex-row-reverse' : ''} ${sorted ? 'font-semibold text-ink' : ''}`}
      >
        {column.heading}
        <Arrow size={14} aria-hidden className={sorted ? '' : 'invisible'} />
      </button>
    </th>
  )
}
