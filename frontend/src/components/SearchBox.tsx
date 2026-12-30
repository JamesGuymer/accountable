import { Search } from 'lucide-react'
import { type KeyboardEvent, useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { type SearchResults, useSearch } from '../api/search'

const PLACEHOLDER = 'Search organizations, contacts and deals'
const KINDS = [
  { kind: 'organizations', heading: 'Organizations' },
  { kind: 'contacts', heading: 'Contacts' },
  { kind: 'deals', heading: 'Deals' },
] as const

/** The kinds that have matches, each result with the address of its page. */
const groupsOf = (found: SearchResults) =>
  KINDS.map(({ kind, heading }) => ({
    heading,
    more: found[kind].total - found[kind].results.length,
    options: found[kind].results.map((result) => ({ ...result, to: `/${kind}/${result.id}` })),
  })).filter((group) => group.options.length > 0)

type Group = ReturnType<typeof groupsOf>[number]
type Option = Group['options'][number]

const LIST = 'absolute top-full left-0 z-30 mt-1.5 w-full rounded-xl bg-raised p-1 shadow-xl shadow-shade/25'

/** Finds organizations, contacts and deals by name, from any page. The list opens under the box as you type. */
export function SearchBox() {
  const [text, setText] = useState('')
  const [isOpen, setOpen] = useState(false)
  const [moved, setHighlight] = useState(0)
  const { wanted, results, error, isCurrent } = useSearch(text)
  const navigate = useNavigate()
  const id = useId()
  const groups = results ? groupsOf(results) : []
  const options = groups.flatMap((group) => group.options)
  // The list can get shorter under the highlight, when someone else deletes a record.
  const highlight = Math.min(moved, options.length - 1)
  const isListed = isOpen && !error && options.length > 0

  const close = () => {
    setText('')
    setOpen(false)
  }
  const type = (typed: string) => {
    setText(typed)
    setOpen(true)
    setHighlight(0)
  }
  const move = (by: number) => setHighlight((highlight + by + options.length) % options.length)
  function press(event: KeyboardEvent) {
    if (event.key === 'Escape') return setOpen(false)
    if (!isListed) return
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault()
      move(event.key === 'ArrowDown' ? 1 : -1)
    }
    // The list can still hold the results of what was typed a moment ago, which Enter mustn't open.
    if (event.key === 'Enter' && isCurrent) {
      navigate(options[highlight].to)
      close()
    }
  }

  return (
    <div className="relative w-[420px]">
      <label className="flex items-center gap-2 rounded-[10px] bg-panel px-3 text-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-cerulean">
        <Search size={16} aria-hidden />
        <input
          role="combobox"
          aria-label={PLACEHOLDER}
          aria-expanded={isListed}
          aria-controls={id}
          aria-autocomplete="list"
          aria-activedescendant={isListed ? `${id}${options[highlight].to}` : undefined}
          placeholder={PLACEHOLDER}
          autoComplete="off"
          value={text}
          onChange={(event) => type(event.target.value)}
          onKeyDown={press}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          className="w-full py-2.5 text-ink outline-none placeholder:text-muted"
        />
      </label>
      {isOpen && error && (
        <p role="alert" className={`${LIST} px-3.5 py-3 font-medium`}>
          {error.message}
        </p>
      )}
      {isOpen && isCurrent && options.length === 0 && (
        <p role="status" className={`${LIST} px-3.5 py-3 text-muted`}>
          Nothing matches '{wanted}'
        </p>
      )}
      {isListed && (
        // Keeps the box in use while a result is clicked. Otherwise the list would close before the click landed.
        <div
          id={id}
          role="listbox"
          tabIndex={-1}
          aria-label="Results"
          onMouseDown={(event) => event.preventDefault()}
          className={LIST}
        >
          {groups.map((group) => (
            <ResultGroup
              key={group.heading}
              group={group}
              idOf={(option) => `${id}${option.to}`}
              highlighted={options[highlight]}
              onHighlight={(option) => setHighlight(options.indexOf(option))}
              onOpen={close}
            />
          ))}
        </div>
      )}
    </div>
  )
}

type GroupProps = {
  group: Group
  idOf: (option: Option) => string
  highlighted: Option
  onHighlight: (option: Option) => void
  onOpen: () => void
}

/** One kind's results: each a line with its name on the left and its detail on the right. */
const ResultGroup = ({ group, idOf, highlighted, onHighlight, onOpen }: GroupProps) => (
  <div role="group" aria-label={group.heading} className="pb-1">
    <p aria-hidden className="px-2.5 pt-2 pb-1 text-xs font-medium text-muted">
      {group.heading}
    </p>
    {group.options.map((option) => (
      <Link
        key={option.id}
        id={idOf(option)}
        role="option"
        aria-selected={option === highlighted}
        tabIndex={-1}
        to={option.to}
        onClick={onOpen}
        onMouseEnter={() => onHighlight(option)}
        className="flex items-baseline justify-between gap-4 rounded-lg px-2.5 py-2 aria-selected:bg-page"
      >
        <span className="truncate font-medium">{option.name}</span>
        {option.detail && <span className="max-w-[45%] shrink-0 truncate text-[13px] text-muted">{option.detail}</span>}
      </Link>
    ))}
    {group.more > 0 && <p className="px-2.5 pt-1 pb-1.5 text-[13px] text-muted">and {group.more} more</p>}
  </div>
)
