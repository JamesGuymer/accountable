import { act, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useLocation } from 'react-router'
import { beforeEach, expect, test, vi } from 'vitest'
import type { SearchResult, SearchResults } from '../api/search'
import { show } from '../testTools'
import { SearchBox } from './SearchBox'

const NOTHING: SearchResults = {
  organizations: { results: [], total: 0 },
  contacts: { results: [], total: 0 },
  deals: { results: [], total: 0 },
}
const some = (...results: SearchResult[]) => ({ results, total: results.length })

const CALLOWAY = {
  organizations: some({ id: 4, name: 'Calloway Logistics', detail: 'Logistics' }),
  contacts: some({ id: 8, name: 'Renee Calloway', detail: 'Calloway Logistics' }),
  deals: some({ id: 3, name: 'Calloway depot solar', detail: null }),
}

/** Answers each search by its text, and keeps the texts that were asked for. */
function serveSearch(answers: Record<string, Partial<SearchResults> | Response>) {
  const asked: string[] = []
  vi.stubGlobal('fetch', async (path: string) => {
    const text = new URL(path, 'http://localhost').searchParams.get('q')!
    asked.push(text)
    const answer = answers[text] ?? {}
    return answer instanceof Response ? answer.clone() : Response.json({ ...NOTHING, ...answer })
  })
  return asked
}

const Address = () => <output aria-label="Address">{useLocation().pathname}</output>

/** The box, with the address beside it. Typing takes no time, so only the pause is waited for. */
function showBox() {
  show(
    <>
      <SearchBox />
      <Address />
    </>,
  )
  return userEvent.setup({ delay: null })
}

const box = () => screen.getByRole('combobox', { name: 'Search organizations, contacts and deals' })
const wait = (milliseconds: number) => act(() => vi.advanceTimersByTime(milliseconds))
const pause = () => wait(250)
const names = () => screen.getAllByRole('option').map((option) => option.textContent)
const highlighted = () => screen.getByRole('option', { selected: true }).textContent
const address = () => screen.getByRole('status', { name: 'Address' }).textContent

/** Types the text, waits out the pause and then for the first result. */
async function find(user: ReturnType<typeof showBox>, text: string) {
  await user.type(box(), text)
  pause()
  await screen.findAllByRole('option')
}

beforeEach(() => {
  vi.useFakeTimers({ shouldAdvanceTime: true })
})

test('nothing is asked before there are two characters, and the spaces around them don’t count', async () => {
  const asked = serveSearch({ wi: CALLOWAY })
  const user = showBox()
  expect(box()).toHaveAttribute('placeholder', 'Search organizations, contacts and deals')
  await user.type(box(), '  w  ')
  pause()
  expect(asked).toEqual([])
  expect(screen.queryByRole('listbox')).toBeNull()
  await user.clear(box())
  await find(user, ' wi ')
  expect(asked).toEqual(['wi'])
})

test('nothing is asked until the typing pauses', async () => {
  const asked = serveSearch({ call: CALLOWAY })
  const user = showBox()
  await user.type(box(), 'ca')
  wait(150)
  await user.type(box(), 'll')
  wait(150)
  expect(asked).toEqual([])
  wait(100)
  await screen.findAllByRole('option')
  expect(asked).toEqual(['call'])
})

test('the groups come in order, an empty one is left out and a long one says how many more there are', async () => {
  const five = [1, 2, 3, 4, 5].map((id) => ({ id, name: `Solar roof ${id}`, detail: 'Calloway Logistics' }))
  serveSearch({ all: { deals: { results: five, total: 12 }, organizations: CALLOWAY.organizations } })
  const user = showBox()
  await find(user, 'all')
  expect(screen.getAllByRole('group').map((group) => group.getAttribute('aria-label'))).toEqual([
    'Organizations',
    'Deals',
  ])
  expect(within(screen.getByRole('group', { name: 'Deals' })).getAllByRole('option')).toHaveLength(5)
  expect(screen.getByRole('group', { name: 'Deals' })).toHaveTextContent('and 7 more')
  expect(screen.getByRole('group', { name: 'Organizations' })).not.toHaveTextContent('more')
})

test('each result has its detail, and one without a detail has only its name', async () => {
  serveSearch({ callow: CALLOWAY })
  const user = showBox()
  await find(user, 'callow')
  expect(names()).toEqual(['Calloway LogisticsLogistics', 'Renee CallowayCalloway Logistics', 'Calloway depot solar'])
  expect(screen.getByRole('option', { name: /Renee Calloway/ })).toHaveAttribute('href', '/contacts/8')
})

test('the first result is highlighted, the arrow keys move the highlight and Enter opens it', async () => {
  serveSearch({ callow: CALLOWAY })
  const user = showBox()
  await find(user, 'callow')
  expect(highlighted()).toContain('Calloway Logistics')
  await user.keyboard('{ArrowDown}')
  expect(highlighted()).toContain('Renee Calloway')
  await user.keyboard('{ArrowDown}{ArrowDown}')
  expect(highlighted()).toContain('Calloway Logistics')
  await user.keyboard('{ArrowUp}')
  expect(highlighted()).toContain('Calloway depot solar')
  await user.keyboard('{ArrowUp}{Enter}')
  expect(address()).toBe('/contacts/8')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(box()).toHaveValue('')
})

test('a click opens a result, closes the list and empties the box', async () => {
  serveSearch({ callow: CALLOWAY })
  const user = showBox()
  await find(user, 'callow')
  await user.click(screen.getByRole('option', { name: /Calloway depot solar/ }))
  expect(address()).toBe('/deals/3')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(box()).toHaveValue('')
})

test('Enter waits for the results of the text as it was typed', async () => {
  serveSearch({ ca: CALLOWAY, cado: { contacts: some({ id: 9, name: 'Cado Reyes', detail: null }) } })
  const user = showBox()
  await find(user, 'ca')
  await user.type(box(), 'do{Enter}')
  expect(address()).toBe('/')
  pause()
  expect(await screen.findByRole('option', { name: 'Cado Reyes' })).toBeVisible()
  await user.keyboard('{Enter}')
  expect(address()).toBe('/contacts/9')
})

test('Escape closes the list and keeps the text, and typing opens it again', async () => {
  serveSearch({ callow: CALLOWAY, callowa: CALLOWAY })
  const user = showBox()
  await find(user, 'callow')
  await user.keyboard('{Escape}')
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(box()).toHaveValue('callow')
  await find(user, 'a')
  expect(box()).toHaveValue('callowa')
})

test('a click outside closes the list and keeps the text, and coming back opens it again', async () => {
  serveSearch({ callow: CALLOWAY })
  const user = showBox()
  await find(user, 'callow')
  await user.click(screen.getByRole('status', { name: 'Address' }))
  expect(screen.queryByRole('listbox')).toBeNull()
  expect(box()).toHaveValue('callow')
  await user.click(box())
  expect(names()).toHaveLength(3)
})

test('text that matches nothing says so', async () => {
  serveSearch({})
  const user = showBox()
  await user.type(box(), ' xyz ')
  pause()
  expect(await screen.findByText("Nothing matches 'xyz'")).toBeVisible()
  expect(screen.queryByRole('option')).toBeNull()
})

test('a search that fails says why', async () => {
  serveSearch({ callow: new Response(null, { status: 500 }) })
  const user = showBox()
  await user.type(box(), 'callow')
  pause()
  expect(await screen.findByRole('alert')).toHaveTextContent("The server isn't answering.")
})

test('when someone else deletes the highlighted result, the highlight moves to the last one left', async () => {
  const answers: Record<string, Partial<SearchResults>> = { callow: CALLOWAY }
  serveSearch(answers)
  const user = showBox()
  await find(user, 'callow')
  await user.keyboard('{ArrowUp}')
  expect(highlighted()).toContain('Calloway depot solar')
  answers.callow = { organizations: CALLOWAY.organizations }
  act(() => void window.dispatchEvent(new Event('visibilitychange')))
  await waitFor(() => expect(names()).toHaveLength(1))
  expect(highlighted()).toContain('Calloway Logistics')
})
