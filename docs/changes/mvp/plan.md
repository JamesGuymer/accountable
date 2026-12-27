# Plan: building the Accountable MVP

How to build what `docs/spec.md` describes. Read the spec first: it holds the rules, the wording, the colors and the layout, and this plan doesn't repeat them. `docs/mockups/4-day-book-board.html` is the approved look.

IDs such as `TAB-4` are the spec's. Every one of them is covered by at least one phase, and by at least one test or check in Proof.

## Files that change

Everything under `backend/`, `frontend/` and `e2e/` is new. `README.md`, `docs/intent.md`, `docs/spec.md` and `docs/mockups/` stay as they are.

### Root

| File | What it does |
| --- | --- |
| `package.json`, `package-lock.json` | The npm commands below, `frontend` as a workspace, and `concurrently`, `@playwright/test` and `tree-kill`. `engines.node` is `^24.15.0 \|\| >=26` |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python 3.12, `fastapi`, `sqlalchemy`, `uvicorn`; `pytest` and `httpx2` for tests. Not a package (`tool.uv.package = false`) |
| `docs/STATUS.md` | Updated at the end of every phase. Ends with the setup, start, reset and test steps |

| Command | Runs |
| --- | --- |
| `npm run dev` | `concurrently --kill-others` with `uv run uvicorn --factory backend.app:create_app --reload --reload-dir backend` and `npm run dev -w frontend` |
| `npm run seed` | `uv run python -m backend.seed` |
| `npm test` | `test:backend`, then `test:frontend`, then `test:e2e`, stopping at the first that fails |
| `npm run test:backend` | `uv run pytest` |
| `npm run test:frontend` | `tsc --noEmit`, then `vitest run` |
| `npm run test:e2e` | `tsc --noEmit -p e2e`, then `playwright test -c e2e` |

Three environment variables let the tests run beside the real app: `ACCOUNTABLE_DB` (the database file), `UVICORN_PORT` (8000, read by uvicorn itself and by Vite's proxy) and `ACCOUNTABLE_WEB_PORT` (5173).

### Backend

| File | What it holds |
| --- | --- |
| `app.py` | `create_app()`: opens the database, adds each file's `router` under `/api`, and turns a broken link (SQLAlchemy's `IntegrityError`) into a 422 |
| `db.py` | `database_path()`, `open_engine(path)`, the `Db` and `Now` dependencies, the shared `metadata`, and `Moment`, a column type that stores UTC and gives back times with their zone |
| `seed.py` | `fill(connection, now)`, `prepare(engine, now)`, `reset(engine, now)`, and the reset command |
| `crm/organizations.py` | `router` and `organization_rows` |
| `crm/contacts.py` | `router` and `contact_rows` |
| `crm/deals.py` | `router` and `deal_rows` |
| `crm/activities.py` | `router` |
| `crm/tables.py` | The five tables |
| `crm/schemas.py` | What the API accepts and returns, listed below |
| `crm/stages.py` | `Stage`, `STAGES`, `OPEN_STAGES`, `PROBABILITY`, `enter_stage`, `place`, `place_on_top`, `furthest_stage` |
| `crm/timeline.py` | `timeline(connection, contact_id=None, deal_id=None)` and `recent(connection, now, limit=10)` |
| `crm/dashboard.py` | `router` and `dashboard(connection, now)` |
| `tests/` | `conftest.py` and the test files under Proof |

Imports go one way, so no two files need each other:

- `db.py` imports nothing of ours, and nothing in `crm/` imports `app.py` or `seed.py`.
- `organizations.py` can use `contact_rows` and `deal_rows`, and `contacts.py` can use `deal_rows`. `deals.py` uses neither of the other two.

### Frontend, in `frontend/`

| File | What it holds |
| --- | --- |
| `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` | Setup, with every frontend library in the spec's list (`LIB-2`), including Tailwind, Radix, Lucide for the icons and Fontsource for the fonts. The Vite config also holds the proxy, `strictPort` and Vitest's settings |
| `src/main.tsx`, `src/App.tsx`, `src/theme.css`, `src/setupTests.ts`, `src/testTools.tsx` | Start-up, the routes, the brand's tokens (from the mockups' `shared.css`), the test setup and the unit tests' sample records |
| `src/api/` | `client.ts` (`request`, `ApiError`), `types.ts`, `queryClient.ts`, `queries.ts`, `mutations.ts` |
| `src/lib/` | `stages.ts` (labels and probabilities), `dates.ts` (`today`, `shortDate`, `fullDate`, `closeDate`, `isLate`, `dueLabel`), `money.ts` (`money`, `compactMoney`, `expectedRevenue`), `count.ts` ("3 deals"), `changes.ts` (what an edit changed), `useRecordId.ts`, `useToday.ts` |
| `src/components/` | `Shell`, `RecordTable`, `RecordPage`, `LinkedRecords`, `RecordLink`, `FormDialog`, `DeleteDialog`, `Field`, `SelectField`, `Badge`, `Timeline`, `ActivityForm`, `DoneButton`, `Panel`, `Figures`, `Notice`, `EmptyState`, `LoadState` |
| `src/pages/organizations/`, `contacts/`, `deals/` | In each: the table page, the record page and the form, such as `DealsPage`, `DealPage` and `DealForm`. Also `StatusFilter` for contacts and `WebsiteLink` for organizations |
| `src/pages/pipeline/` | `PipelinePage`, `Board`, `Column`, `Card`, and `boardState.ts` for the order and the totals |
| `src/pages/dashboard/` | `DashboardPage`, `RecentActivity`, `Headlines`, `OpenPipeline`, `MonthlyCharts`, `SalesFunnel`, `funnelShape.ts`, `FollowUps`, `dueSummary.ts`, `DayBlock`, `OwnerLink`, `chartTip` |

Unit tests sit beside the file they test, such as `boardState.test.ts`.

### End-to-end tests, in `e2e/`

`playwright.config.ts`, `tsconfig.json`, `fixtures.ts` (resets the data before each test and fails a test that logs a browser error), `app.ts` (starts and stops a second copy of the app), `drag.ts`, `forms.ts`, and the spec files under Proof.

### What the API returns

Names are the same in `schemas.py` and `types.ts`. Stages are `new`, `qualified`, `proposal`, `negotiation`, `won` and `lost`; statuses are `lead`, `qualified` and `customer`; activity types are `note`, `call` and `email`. The screens show them with a capital.

| Shape | Fields |
| --- | --- |
| `OrganizationRow` | id, name, website, industry, notes, contact_count, deal_count, open_deal_count |
| `ContactRow` | id, name, email, phone, job_title, status, organization_id, organization_name, deal_count, activity_count |
| `DealRow` | id, name, organization_id, organization_name, contact_id, contact_name, stage, value, probability, expected_close_on, closed_on, position, activity_count, stage_change_count |
| One organization | `OrganizationRow` with `contacts` and `deals` |
| One contact | `ContactRow` with `deals` |
| One deal | `DealRow` |
| `TimelineEntry` | kind (`activity` or `stage_change`), id, moment, type, description, follow_up_on, done, from_stage, to_stage, contact and deal (each an id and name, or null) |
| `Dashboard` | `headline` (won_revenue, won_deals, open_value, expected_revenue); `months` (month as `2026-12`, revenue, deals), oldest first; `pipeline` (stage, deals, value, expected_revenue); `funnel` (stage, value, moved_on as a whole percentage or null); `follow_ups` (id, type, description, follow_up_on, contact, deal, organization_name); `recent` (`TimelineEntry`) |

The body of `POST /api/deals/{id}/move` is `stage` and `before_id`, the card to sit above, or null for the end of the column.

## Order of work

Nine phases. Each one leaves the app working and its tests passing, so each is a good place to commit. The owner makes the commits.

In every phase: write the phase's tests from Proof first, watch them fail, then build. Finish by running `npm test`, looking at the screen in Chrome beside the mockup, and updating `docs/STATUS.md`.

### Choices the spec leaves open

| Question | Choice |
| --- | --- |
| Which way the Deals table is first sorted | Latest close date first, so open deals sit above ones closed a year ago. Blank dates always go last |
| "Closed in the last 30 days" | 30 dates, counting today |
| Rounding expected revenue | Add up value times probability, divide by 100 once at the end, and round halves up |
| The largest deal value | $1,000,000,000. Without a limit, a huge number crashes the database driver |
| An activity dated in the future | It shows in its timeline, but not in the dashboard's recent activity until then |
| Who fills in a deal's organization from its contact | The form, when the contact is chosen. It follows a change of contact, until an organization is chosen by hand. The API saves what it's given |
| A website typed without `https://` | The link adds it. Only `http` and `https` addresses become links |
| A funnel label that doesn't fit | If the band is narrower halfway down than its name and value, they go to the right of it, in Midnight |
| The line beside the dashboard's heading | "Three follow-ups are overdue and one is due today." It leaves out whichever part is zero, and with neither says "No follow-ups are overdue or due today." Numbers are words up to nine |
| Clicking outside an open form | Nothing happens, so typing isn't lost. Escape and Cancel close it |

### Phase 1: an empty app that starts and tests itself

Covers ALL-1, ARCH-1, CODE-1, DEC-1, DEC-2, LAY-2, LIB-1, LIB-2, LOOK-1, LOOK-2, LOOK-3, LOOK-7, RUN-2.

1. The empty folders `node_modules`, `frontend/node_modules`, `.venv` and `backend/data` are already there, set to be ignored by Dropbox. Install into them and don't delete them. Create the root files, `create_app()` with a temporary `GET /api/health`, and a Vite React app with the fonts, `theme.css` and `Shell`, which has the five navigation links and an empty page for each.
2. Set Vite's port with `strictPort`, so it fails clearly if the port is taken, and send `/api` to `http://127.0.0.1:` and the API's port. Using `localhost` there can pick the wrong kind of address. Don't set a host for either server: left alone, both listen only on this computer.
3. Add one passing test to each of the three suites. Playwright uses `channel: 'chrome'`, one worker, a 1440 by 900 window, and starts `npm run dev` on ports 5273 and 8100 with `backend/data/e2e.db`.

**Done when** `npm run dev` shows the five sections, `npm test` passes, and breaking any one test makes it fail.

### Phase 2: try the drag and drop

Covers DEC-4, PIPE-2, PIPE-3.

The riskiest part, so it comes before anything depends on it.

1. Write `Board`, `Column` and `Card` to take their cards as props and report a drop through `onMove({ id, stage, before_id })`. Feed them 60 made-up deals held in memory.
2. Use `useSortable` with the stage as its `group`, a low-priority `useDroppable` on each column so an empty one accepts cards, and `move` from `@dnd-kit/helpers` (also pinned to 0.5.4) while dragging. Call `onMove` only when the drag ends, wasn't cancelled and changed something.
3. By default a drag can't start on a link. Set the pointer sensor so that it can, after 5 pixels of movement, and set `draggable={false}` on the deal's name, so the name both opens the deal and drags the card.

**Done when** all of these work in Chrome, by hand and in `board.spec.ts` (the refresh checks come in Phase 7):

- Drop at the top, middle and end of another column, in an empty column, and higher and lower in the same column.
- Move a card to another column with the keyboard: Space, arrows, Space. Escape puts it back.
- Click a name to open the deal, without starting a drag.
- Drag to a column whose end is below the window, with the page scrolling.

If any of them can't be made to work, switch to `@atlaskit/pragmatic-drag-and-drop` 4.0.2 inside these three files and tell the owner. The props stay the same, so nothing else changes. Its keyboard support has to be added, as a "Move to" menu on each card.

### Phase 3: the data and its rules

Covers ALL-5, CODE-2, DATA-1, DATA-2, DATA-3, DATA-4, DATA-5, DATA-6, DATA-7, DEC-3, DEL-2, DEL-3, DEL-4, DEL-5, EDIT-7, LIB-3, PIPE-5, RUN-3, RUN-4, RUN-5, RUN-6, STG-1, STG-2, STG-3, STG-4, STG-5, STG-6, STG-7, STG-8, TEST-1, TEST-5.

No screens change in this phase.

1. **`db.py`.** Open SQLite with `connect_args={"isolation_level": None}` and start each transaction in the engine's `begin` event: `BEGIN IMMEDIATE` for a save, so that two at once take turns, and `BEGIN` for a load. Turn on foreign keys for every connection with `setconfig(sqlite3.SQLITE_DBCONFIG_ENABLE_FKEY, True)`. The shared `metadata` is here so that a later part of the business can link to the CRM's tables.
2. **The two dependencies.** `Db` opens one transaction for each request and must be declared with `Depends(..., scope="function")`. `Now` gives the current local time with its zone; "today" is always its date. Tests replace `Now`.
3. **`tables.py`.** Links use `ondelete="SET NULL"`, and activities and stage changes use `ondelete="CASCADE"`. A check allows exactly one of `contact_id` and `deal_id`. Names and emails aren't unique.
4. **`enter_stage(connection, deal_id, to_stage, now, from_stage)`.** The only code that applies a stage's rules: probability, closing date, the main contact becoming a customer, and the `stage_changes` row. `from_stage=None` means the deal is being added, so there is no row.
5. **`place(connection, deal_id, stage, before_id)`.** Puts the deal in its place and renumbers the column from 0. `place_on_top` uses it. A `before_id` that isn't in the column is a 422.
6. **`furthest_stage(current, visited)`.** `visited` is every stage in the deal's `stage_changes`. It returns the furthest open one, or New if there are none.
7. **`seed.py`.** Start from the companies and deals in the mockups' `shared.js`, so the finished screens can be compared with the mockup. No randomness. No moment is later than now, and one deal is won today, so this month has a win even on the 1st. `create_app()` calls `prepare`, which creates and fills the tables only if there are none. `reset` drops, creates and fills them. Each is one transaction. From here on, `fixtures.ts` resets the data before each end-to-end test.

**Done when** `test_db.py`, `test_stages.py` and `test_seed.py` pass, and `npm run seed` works while the app is running.

### Phase 4: the API

Covers ACT-1, ACT-2, ACT-3, ALL-2, API-1, API-2, API-3, API-4, API-5, DASH-1, DASH-2, DASH-3, DASH-4, DASH-5, DASH-6, DASH-7, DASH-8, DASH-9, DEC-5, DEC-6, EDIT-1, EDIT-2, EDIT-3, EDIT-4, EDIT-5, STG-1, STG-3, STG-5, TEST-1, TEST-5.

1. Organizations, contacts and activities: each one's file in `crm/`, and `schemas.py`. Names are trimmed and can't be blank. Blank optional text is saved as null. A PATCH changes only the fields it's sent, and null for a required field is a 422. A contact added without a status is a Lead, and an activity added without a time happened now. Stage changes have no route of their own, so nothing can edit or delete one.
2. Deals. One added without a stage is New, with that stage's probability. When editing, save the other fields first, then call `enter_stage` if the stage changed, so a contact chosen in the same edit becomes the customer. Then apply any probability or closing date that was given. These are a 422: a probability that isn't a whole number from 0 to 100, a probability other than the stage's on a Won or Lost deal, a closing date in the future, a closing date on an open deal, and no closing date on a closed one.
3. `move`, `timeline.py` and `dashboard.py`. Remove the temporary health route, and have Playwright wait for `/api/dashboard` instead.

**Done when** `test_records.py`, `test_deals.py`, `test_timeline.py` and `test_dashboard.py` pass.

### Phase 5: the tables and forms

Covers ALL-2, ALL-3, ALL-4, DEL-1, EDIT-1, EDIT-2, EDIT-3, EDIT-5, EDIT-6, LIB-3, LOOK-4, LOOK-5, LOOK-6, STG-3, STG-5, STG-9, TAB-1, TAB-2, TAB-3, TAB-4, TAB-5, TAB-6, TAB-7, TAB-8, TEST-2.

1. **`queryClient.ts`.** `networkMode: 'always'` for loading and saving. Every save shares one `scope`, so they run one at a time in order. Retry only when the server can't be reached or fails, never on a 404 or 422.
2. **`mutations.ts`.** `useSave(kind)` and `useRemove(kind)` reload everything after a save. An edit sends only the fields that were changed, so a form opened a while ago can't undo a change made in another window. When it worked, return the reload's promise, so the save counts as pending until the new data is in. When it failed, reload without waiting. After a delete, don't reload the deleted record itself. A failed save shows its message in the open dialog, or in `Notice` when there isn't one.
3. **`RecordTable`.** Each column gives `heading`, `sort(row)`, `text(row)` and, if needed, `cell(row)`. The search looks in `text`, which is what the screen shows, so "$48,000" and "Negotiation" are both found. Use Table 9's `useTable` with sorting that always goes up then down (`enableSortingRemoval: false`, `sortDescFirst: false`), blanks last, and `getColumnCanGlobalFilter` set for every data column. The name in each row links to the record's page, which shows only the name until Phase 6. An empty table says so and offers its Add button. A search with no matches offers to clear it.
4. **Organizations, then Contacts, then Deals:** the table, form and delete dialog for one before starting the next. Radix Select can't hold an empty value, so "No organization" and "No contact" use `none` and are sent as null.
5. **`DealForm`** shows "Expected close date" for an open stage and "Closing date" for Won or Lost, starting at today and no later. Choosing a stage sets the probability, which is locked for Won and Lost. A new deal starts at New and 10%, and a new contact starts as a Lead.

**Done when** the table tests in `records.spec.ts` pass, and all three tables have an empty state for no records and another for no matches.

### Phase 6: record pages and timelines

Covers ACT-1, ACT-2, ACT-3, ACT-4, ALL-4, DEL-1, EDIT-4, PAGE-1, PAGE-2, PAGE-3, PAGE-4, PAGE-5, STG-4, TEST-2.

1. The three record pages, each with Edit and Delete, and a clear message and a way back if the record doesn't exist. Edit opens the same form as the table. An empty list of contacts or deals says so and offers to add one, with this record already chosen.
2. `Timeline` and `ActivityForm`: log, edit, delete, and mark done or not done. A new activity starts at the current time. Done is offered only when there is a follow-up date, and clearing the date clears it. Stage changes read "Moved from Proposal to Negotiation" and have no Edit or Delete. An empty timeline says so and offers Log activity.
3. Deleting from a record page goes back to its table.

**Done when** the rest of `records.spec.ts` passes, with `timeline.spec.ts` except its dashboard checks, and every linked record can be clicked through to.

### Phase 7: the pipeline on real data

Covers ALL-3, ALL-4, DEC-7, LAY-1, LAY-14, LAY-15, LOOK-6, PIPE-1, PIPE-2, PIPE-3, PIPE-4, PIPE-5, PIPE-6, PIPE-7, PIPE-8, PIPE-9, TEST-2.

1. **`boardState.ts`**, all plain functions: `columnsOf(deals, today)`, `applyMove(deals, move, today)`, `totals(deals)` and `beforeId(ids, id)`.
2. **`useMoveDeal`.** Don't edit the loaded data. The board shows the saved deals with every pending move applied on top, read with `useMutationState`. A failed move stops being pending, so its card goes back without extra code, even after several quick drags. Applying a move twice must give the same result as once.
3. The header figures, column figures, "Last 30 days", Late badges, value blocks, and the Add buttons that open `DealForm` at that stage. An empty column says "No deals" under its Add button.

**Done when** `board.spec.ts` passes on real data, and the screen matches the mockup at 1280 and 1440 wide.

### Phase 8: the dashboard

Covers ALL-4, DASH-1, DASH-2, DASH-3, DASH-4, DASH-5, DASH-6, DASH-7, DASH-8, DASH-9, DASH-10, DEC-6, DEC-7, LAY-1, LAY-3, LAY-4, LAY-5, LAY-6, LAY-7, LAY-8, LAY-9, LAY-10, LAY-11, LAY-12, LAY-13, LAY-16, LOOK-6.

1. The three columns, the date heading with its Instrument Serif line, recent activity, headline figures and follow-ups. Each entry and follow-up links to its contact or deal, and a follow-up's circle marks it done. When either list is empty, it says so and links to Contacts, where an activity can be logged.
2. `OpenPipeline` as plain HTML bars, and `MonthlyCharts` with Recharts, sharing one row of months.
3. `SalesFunnel`: a Recharts `Funnel` with `lastShapeType="rectangle"` and a `shape` that draws the path from `funnelShape.ts`. Copy the curve from `band()` in the mockup. Labels that don't fit go beside their band, which the mockup doesn't show. With no deals, show an empty state that links to Deals.

**Done when** `dashboard.spec.ts`, `start.spec.ts` and the dashboard checks in `timeline.spec.ts` pass, every chart has a tooltip, and the screen matches the mockup at 1280 and 1440 wide.

### Phase 9: finish

Covers OUT-1, RUN-1, RUN-2, TAB-8, TEST-3, TEST-4.

1. Write `restart.spec.ts`, `empty.spec.ts` and `everyday.spec.ts`, and run the full `npm test`.
2. Do the checks by hand at the end of Proof, and fix what they find.
3. Write the setup, start, reset and test steps in `docs/STATUS.md`, follow them exactly in a fresh copy of the repo, and delete anything left unused.
4. Show the owner a screenshot of every screen for approval (criterion 7).

**Done when** the owner approves the screens and all eight criteria are met.

## Risks

The riskiest step is Phase 2. The next is Phase 7, where dragging, saving and the live figures meet.

| Risk | What we do about it |
| --- | --- |
| **Drag and drop falls short.** `@dnd-kit/react` is at version 0.5.4 and changes often | Try it in Phase 2 against a fixed list, behind props that let us swap it. Pin all `@dnd-kit` versions exactly |
| **A save is reported before it's stored.** FastAPI normally finishes a dependency after sending the response, so a reload could show old data and a failed save would look fine | `scope="function"` on `Db`, with a test that a failed commit returns an error |
| **Saving silently stops when the internet drops.** TanStack Query pauses its requests when the browser goes offline, even to this computer | `networkMode: 'always'`, with an end-to-end test that sends the window's `offline` event and then saves. Playwright's `setOffline` would block this computer too |
| **Quick drags followed by a failure leave the board wrong** | Show pending moves on top of the saved data instead of editing it and undoing |
| **Dates shift by a day.** JavaScript reads `2026-12-26` as midnight UTC, which is the 25th in America | Compare plain dates as text and format them only in `dates.ts`. Vitest runs in New York time |
| **The board and dashboard differ by a dollar.** Python rounds 2.5 to 2 and JavaScript rounds it to 3 | One rounding rule, tested on both sides. The columns' expected revenue can still differ from the board's total by a dollar or two, because each is rounded once |
| **The stage rules exist twice:** in `stages.py`, and in `boardState.ts` so the figures change at once | Both are tested against the spec's table, and the server's answer replaces the browser's after each save |
| **Links aren't enforced.** SQLite ignores foreign keys unless each connection turns them on | Done in `open_engine`, with a test for each delete rule |
| **The search misses a column.** TanStack Table decides what is searchable from the first row, so a blank there hides the column | Set it for every column, with a test whose first row is blank |
| **Deleting a record from its own page asks for it again** and logs a 404 | Leave the deleted record out of the reload, with an end-to-end test |
| **New major versions.** TanStack Table 9, React Router 8 and TypeScript 7 differ from most examples online | Read the types in `node_modules` before using them. Table 9 has `useTable`, not `useReactTable` |
| **The funnel's shape.** Read in Recharts' types and source, but not yet tried | If it can't be done cleanly, draw the funnel as plain SVG from the same `funnelShape.ts` |
| **Node 24.0 to 24.14 won't do.** jsdom 31 needs 24.15 or later | Say so in `engines` and `docs/STATUS.md` |
| **The repo is in a Dropbox folder.** Dropbox may sync `node_modules`, `.venv` and the open database, which is slow and can lock files | The owner is keeping it there, so Dropbox is set to ignore `node_modules`, `frontend/node_modules`, `.venv` and `backend/data`. Installing keeps that setting, but deleting one of the folders, or running `uv venv --clear`, loses it. `docs/STATUS.md` has the command to set it again |
| **The end-to-end tests use the real date,** so one running at midnight could fail | Accepted. They compare before and after, and use dates counted from today. The unit tests all set the date |

All the npm packages were installed together in a trial on December 26, 2026, with Node 24.15 and npm 12.0.1, without conflicts. With npm 12, use a plain `npm install`: adding `--dry-run` or `--package-lock-only` fails on a Tailwind package.

### Decided against

- **Base classes, service or repository layers, and a plugin system.** Each kind of record is one short file of routes and queries. A folder for the CRM is all that ERP needs from us now.
- **Generating the frontend's types from the API.** It adds a tool and a step for about ten shapes.
- **Storing the board in the browser and saving in the background.** The database stays the only copy, so a refresh always shows the truth.
- **Row numbers in the move request.** Older closed deals aren't on the board, so the browser doesn't know the real numbers.
- **Storing the furthest stage or the previous close date.** Both can be worked out, so neither can go out of date.
- **A form library, a migration tool and a state library.** The spec's forms are short, the data can be reset, and TanStack Query already holds the server's data.
- **A setting that changes the app's date for tests.** The unit tests pass the date in, and the end-to-end tests don't need it.

## Proof

`npm test` runs everything in the first three parts. The tests use their own databases, so the real one is never touched. The Covers columns list the spec's IDs.

### Backend unit tests, pytest

Together these cover TEST-1 and TEST-5. Each test gets a new temporary database and a fixed `Now` of December 26, 2026, unless it says otherwise.

| File | Tests | Covers |
| --- | --- | --- |
| `test_app.py` | Requests to this computer are answered, and ones addressed to another host name are refused | ARCH-1 |
| `test_db.py` | A new database gets the sample data. An emptied one isn't refilled. A setup that fails partway leaves nothing behind. Changes are there after the app is created again. A failed commit returns an error. Saves at the same moment take turns, and loading the sample data waits for them. The file is `backend/data/accountable.db` unless `ACCOUNTABLE_DB` is set. A dollar amount, date and time come back as they went in, with times in UTC | ALL-2, CODE-2, DATA-1, DATA-7, RUN-4 |
| `test_stages.py` | Each of the six stages sets its probability. Won and Lost set today's date, and reopening clears it and keeps the expected date. At 11 at night in New York, "today" is still that day. Won makes the contact a customer, reopening doesn't undo it, and a deal with no contact works. Moving adds one entry, and adding a deal adds none. `place` at the top, middle and end, within a column and across columns, and into an empty one. `furthest_stage` for lost at Proposal, added straight into Lost, won, and reopened | ALL-5, DATA-2, DATA-3, DATA-4, DEC-3, PIPE-2, STG-2, STG-4, STG-5, STG-6, STG-7, STG-8 |
| `test_records.py` | Add, read, edit and delete each kind. Blank and spaces-only names are refused. Two contacts with the same name and email are both kept. A contact without a status is a Lead, and an activity without a time happened now. A PATCH leaves other fields alone, and null for a name is refused. Missing records are 404, and a link to a missing record is 422. So are an id too large for the database and a time with no date in UTC. Every row of the spec's delete table, including the counts used in the dialogs | API-1, API-5, DATA-5, DEL-2, DEL-3, DEL-4, DEL-5, EDIT-1, EDIT-2, EDIT-4, EDIT-7 |
| `test_deals.py` | Adding, editing and moving a deal into a stage give the same probability, closing date and contact status. A given probability or closing date wins. Each 422 in Phase 4 is refused. A value of 0 and of the limit are accepted; -1, 10.5 and one over the limit are refused. A probability of 0 and 100 are accepted; -1, 50.5 and 101 are refused. A deal without a stage is New at 10%. A hand-set probability survives an edit that keeps the stage. New deals and stage edits go to the top. A move above a card in another column is refused and changes nothing | API-2, API-3, API-4, API-5, DEC-5, EDIT-3, EDIT-5, PIPE-5, STG-1, STG-3, STG-5 |
| `test_timeline.py` | Newest first, with both kinds mixed. A contact's timeline includes their deals' entries, each with its deal, and leaves out deals where they aren't the main contact. An activity on both or neither of a contact and deal is refused. Clearing a follow-up date clears done | ACT-1, ACT-2, ACT-3, DATA-6 |
| `test_dashboard.py` | Each figure against a small set of deals worked out by hand. Twelve months including empty ones, across a new year. A closing date edited to last month moves the revenue there. The funnel for open, lost, won and reopened deals, a deal won two years ago still in the funnel, and no share when a stage has no value. Follow-ups in order, without done ones. The 10 latest entries, without future ones. An empty database gives zeros. A total ending in exactly 50 cents rounds up | DASH-1, DASH-2, DASH-3, DASH-4, DASH-5, DASH-6, DASH-7, DASH-8, DASH-9, DEC-3, DEC-6, LAY-13 |
| `test_seed.py` | Every count and condition in the spec's sample data, when loaded on December 26, January 1, March 1, February 29 and December 31. Nothing has happened in the future. Reset replaces changed data | RUN-3, RUN-5, RUN-6 |

### Frontend unit tests, Vitest

Together these cover TEST-2 and TEST-5.

| File | Tests | Covers |
| --- | --- | --- |
| `dates.test.ts` | A date stays the same day in New York. Late yesterday, not today. Closed deals are never late. Follow-ups read "3 days overdue", "1 day overdue", "Today" and "Jan 4". The close date shown for open and closed deals | DASH-10, DATA-2, DATA-7, STG-9 |
| `money.test.ts` | "$48,000", "$0", "$950", "$48k", "$2.26M", and 999,600 as "$1.00M". The same rounding cases as the backend | LOOK-5, PIPE-6 |
| `RecordTable.test.tsx` | Search ignores case and looks in every column, with blanks in the first row. Sort up, then down, and never off. Blanks last both ways. Stages in pipeline order. No records and no matches show different messages, one with the Add button and one that clears the search | ALL-4, TAB-4, TAB-5 |
| `ContactsPage.test.tsx` | The status filter, alone and with the search | TAB-6 |
| `WebsiteLink.test.ts` | `https://` is added when it's missing. Only web addresses become links | EDIT-1 |
| `OrganizationForm.test.tsx` | Only the name is required. What was typed is sent, with blanks as null. An edit sends only what was changed | EDIT-1 |
| `ContactForm.test.tsx` | A new contact starts as a Lead. "No organization" is sent as null. An edit sends only what was changed | EDIT-2 |
| `ActivityForm.test.tsx` | A new activity starts at the current time. Done appears only with a follow-up date. An edit sends only what was changed | EDIT-4 |
| `Timeline.test.tsx` | A stage change reads "Moved from Proposal to Negotiation" and has no Edit or Delete. An activity can be marked done and not done again. An empty timeline offers Log activity | ACT-2, ACT-4, ALL-4, STG-4 |
| `dueSummary.test.ts` | Both, only overdue, only today, neither, and more than nine | LAY-3 |
| `DealForm.test.tsx` | A new deal starts at New and 10%. Choosing a stage sets the probability, and Won and Lost lock it. Going back to the deal's own stage restores its probability and closing date. The close date field changes with the stage. Choosing a contact fills an empty organization, and leaves a chosen one. Changing the contact changes an organization that was filled in. An edit sends only what was changed, and a new stage always brings its probability and closing date. A failed save keeps what was typed and shows why | ALL-3, EDIT-3, EDIT-6, STG-3, STG-5 |
| `DeleteDialog.test.tsx` | The wording for each kind, with counts of 0, 1 and 2 | DEL-1 |
| `App.test.tsx` | A page left open overnight moves on to the new day, and the dashboard loads its figures again | ALL-5, DASH-1, STG-9 |
| `Board.test.tsx` | A card let go before its last step is drawn still lands under the pointer | PIPE-2 |
| `boardState.test.ts` | Columns in order. Closed 29 days ago shows, 30 doesn't. A move to each stage changes the figures and probability. A move within a column. The same move twice. Two pending moves together. `beforeId` in the middle and at the end | PIPE-1, PIPE-6, PIPE-7, PIPE-8, PIPE-9, STG-2 |
| `funnelShape.test.ts` | Each band starts as wide as its value and ends as wide as the next. The last is straight. A value of 0 gives no `NaN`. A label goes inside a wide band and beside a narrow one | LAY-10, LAY-11, LAY-12 |

### End-to-end tests, Playwright in Chrome

Together these cover TEST-3 and TEST-5. Every test starts from the sample data and fails if the browser logs an error, except the ones that cause a failure on purpose.

| File | Criteria | Tests | Covers |
| --- | --- | --- | --- |
| `start.spec.ts` | 1 | `/` opens the dashboard. Each section has sample data. Nothing is requested from outside this computer. Neither server answers on the computer's network address | ALL-1, ARCH-1, RUN-2 |
| `records.spec.ts` | 2, 3 | Each table's columns and first sort order match the spec. Clicking a name opens the record. For each kind: add, search, sort, edit, refresh and delete, reading the dialog's wording and checking what's left of its linked records. Filter contacts by status. Record pages show their linked records, and clicking one opens it. Edit and delete from a record page. A form doesn't stay open when the browser jumps back to another record. Renaming a deal in a form opened before it was won leaves it won. Save after the browser reports that it's offline | ALL-2, DEL-1, DEL-2, DEL-3, DEL-4, PAGE-1, PAGE-2, PAGE-3, PAGE-4, PAGE-5, TAB-1, TAB-2, TAB-3, TAB-4, TAB-5, TAB-6, TAB-7 |
| `board.spec.ts` | 4 | The drags and keyboard moves in Phase 2, each still there after a refresh. The board's, columns' and deal's figures change before the save finishes, using a delayed response. A failed save puts the card back and says so. Won sets the date and makes the contact a customer. Reopening restores the expected date. Add a deal in a column. The board keeps working when a deal is deleted elsewhere during its drag. Late deals have a badge here and in the table | ALL-3, DEC-4, PIPE-1, PIPE-2, PIPE-3, PIPE-4, PIPE-7, PIPE-9, STG-5, STG-6, STG-7, STG-9 |
| `timeline.spec.ts` | 5 | Log a note, call and email on a contact and a deal. Edit, delete, mark done and mark not done. A stage change reads "Moved from Proposal to Negotiation" on the deal, its contact and the dashboard. A follow-up due yesterday and one due tomorrow show on the dashboard until marked done there. Recent entries and follow-ups open their contact or deal | ACT-1, ACT-3, ACT-4, DASH-6, DASH-7, DEL-5, STG-4 |
| `dashboard.spec.ts` | 6 | The figures match the API's deals, added up in the test. Winning a deal raises this month's revenue and deals by exactly that deal. Losing one keeps it in the funnel up to its stage. The line chart, bar chart, pipeline and funnel are drawn | DASH-1, DASH-2, DASH-3, DASH-4, DASH-5, DASH-8, DASH-9 |
| `restart.spec.ts` | 1, 2 | With no database file, `npm run dev` starts with sample data. A change is there after stopping and starting. `npm run seed` brings the sample data back | ALL-2, CODE-2, RUN-3, RUN-4 |
| `empty.spec.ts` | 2, 5 | With everything deleted, each of the five sections says it's empty and offers the way to add something. So do an empty pipeline column, and the lists and timelines of a new organization, contact and deal | ALL-4 |
| `everyday.spec.ts` | 2, 4, 5, 6 | One salesperson's day from start to finish: new organization, contact and deal, a call with a follow-up, across the board to Won, then the dashboard. Also: 500 deals added through the API all show in the table, and a search takes less than a second | TAB-8 |

### By hand

- **Criterion 1:** follow `docs/STATUS.md` in a fresh copy, then start it with the Wi-Fi off. Covers LIB-1, RUN-1 and RUN-2.
- **Criterion 7:** every screen, dialog, empty state and error at 1280 and 1440 wide, beside the mockup and the brand skill. Include a deal value small enough to push a funnel label outside its band. The owner approves each. Covers DEC-1, DEC-2, DEC-7, LAY-1, LAY-2, LAY-3, LAY-4, LAY-5, LAY-6, LAY-7, LAY-8, LAY-9, LAY-10, LAY-11, LAY-12, LAY-13, LAY-14, LAY-15, LAY-16, LOOK-1, LOOK-2, LOOK-3, LOOK-4, LOOK-5, LOOK-6, LOOK-7 and TEST-4.
- **Criterion 8:** use every section and every action in the intent in Chrome, with the console open. Include a very long name, a double-click on Save, two windows open on the same deal, and the backend stopped while saving. Covers TEST-4.
- **Against the spec:** compare the files and the two lists of libraries with the spec, and check that nothing it leaves out has been added. Covers ARCH-1, CODE-1, LIB-2, LIB-3 and OUT-1.
