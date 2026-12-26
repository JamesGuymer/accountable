# Spec: the Accountable MVP

The requirements and the design for the MVP in `docs/intent.md`, on the stack in `docs/TECH_STACK.md`. If this file and the intent disagree, the intent wins, except for the decisions below.

## Decisions

Agreed after the intent was written, so where the two differ, these win.

1. **Stage colors:** the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean). Won is Midnight and Lost is a muted grey-blue. Raspberry is only for late, overdue and Delete.
2. **Readable text:** white on Cerulean or Raspberry is only for large or bold text, because the contrast is too low when small. Small badges use a pale tint with a darkened version of the color.
3. **Reopened deals in the funnel:** a deal counts in Won only while it is won. Once reopened, it counts up to its furthest open stage.
4. **Drag and drop:** `@dnd-kit/react`, pinned to an exact version because it hasn't reached version 1, and tried on the board early in the build. If it falls short, use `@atlaskit/pragmatic-drag-and-drop` (4.0.2).
5. **Deal values:** whole US dollars, with no cents.
6. **Dashboard period:** the monthly charts cover the last 12 months including this one. The funnel covers every deal.
7. **Layout:** the dashboard of mockup 2 with the pipeline board of mockup 3 and a new top-down funnel, as shown in `docs/mockups/4-day-book-board.html`. The details are under "Layout" in the design.

## Requirements

The numbers in brackets are the intent's success criteria.

### Everywhere

- A navigation bar links to Dashboard, Organizations, Contacts, Deals and Pipeline. The app opens on the dashboard. (1)
- Every change is saved to the database as it's made, and survives a refresh and a restart. (2)
- If a change can't be saved, the app says so and shows the last saved data. A form that fails keeps what was typed.
- A screen, table, column or timeline with nothing in it says so and offers the way to add something.
- "Today" is the date on the computer Accountable runs on.

### Tables: Organizations, Contacts and Deals (2, 3)

| Table | Columns | First sorted by |
| --- | --- | --- |
| Organizations | Name, industry, website, contacts, open deals | Name |
| Contacts | Name, organization, job title, email, phone, status | Name |
| Deals | Name, organization, main contact, stage, value, probability, close date | Close date |

- The search box filters as you type, ignoring case, across every column shown.
- Clicking a heading sorts by it, and clicking again reverses the order. Stages sort in pipeline order.
- Contacts can be filtered by all, lead, qualified or customer. The filter and the search work together.
- An Add button opens a form. Each row has Edit and Delete, and clicking the name opens the record's page.
- All the rows are on one page. The tables stay quick at 500 records, so there is no paging.

### Record pages (3, 5)

- **Organization:** its details, contacts and deals.
- **Contact:** its details, organization, the deals where they are the main contact, and a timeline.
- **Deal:** its details, organization, main contact and a timeline.
- Every page has Edit and Delete. Contact and deal pages also have Log activity.
- Every linked record shown can be clicked to open it.

### Adding and editing

| Record | Required | Optional |
| --- | --- | --- |
| Organization | Name | Website, industry, notes |
| Contact | Name, status (starts as Lead) | Email, phone, job title, organization |
| Deal | Name, stage (starts as New), value | Organization, main contact, probability (starts as the stage's), expected close date |
| Activity | Type, description, when it happened (starts as now) | Follow-up date, done |

- A deal's value is in whole US dollars, zero or more, and its probability is a whole number from 0 to 100.
- Choosing a deal's main contact fills in their organization if the deal has none. The two can differ.
- Duplicate names and emails are allowed.

### Deleting (2)

A dialog names the record and says exactly what will happen, with counts, for example: "Delete Northwind Foods? Its 3 contacts and 2 deals will stay, with no organization set."

| Deleting | Keeps | Also deletes |
| --- | --- | --- |
| Organization | Its contacts and deals, with no organization | Nothing |
| Contact | Its deals, with no main contact | Activities logged on the contact |
| Deal | Its organization and contact | Activities logged on the deal and its stage changes |
| Activity | The contact or deal | Nothing |

### Changing a deal's stage (4, 5)

The same rules apply whether the card is dragged or the deal is edited.

| Stage | Usual probability |
| --- | --- |
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

- The deal takes the new stage's probability. One set by hand lasts until the next change of stage. For Won and Lost it can't be changed.
- An entry such as "Moved from Proposal to Negotiation" is added to the timeline.
- **Moving to Won or Lost** sets the closing date to today. It can be edited, but not to a future date.
- **Moving to Won** also makes the main contact a customer.
- **Moving back to an open stage** removes the closing date, so the expected close date applies again. The contact's status doesn't change.
- A deal added straight into Won or Lost follows the same rules, but has no "Moved" entry.
- A deal is **late** when it's open and its expected close date is before today. A deal due today isn't late.

### Pipeline (4)

- There are six columns, in stage order. A card shows the deal's name, organization, value and close date, a Late badge if it's late, and a block that shows its value and probability.
- A card can be dropped anywhere in any column, and stays there after a refresh.
- Cards can also be moved with the keyboard.
- Each column has an Add button, which opens the deal form at that stage.
- New deals, and deals whose stage was changed by editing, go to the top of their column.
- The top of the board shows the total value and expected revenue of all open deals. Expected revenue is value times probability.
- Each open column shows its number of deals, total value and expected revenue. Won and Lost show their number and total value.
- Won and Lost show, and add up, only the deals closed in the last 30 days, and are labelled "Last 30 days".
- Every figure changes as soon as the card is dropped, without waiting for the save. If the save fails, the card goes back.

### Activities and timelines (5)

- An activity is a note, call or email on one contact or one deal.
- Timelines are newest first and mix activities with stage changes. Stage changes can't be edited or deleted.
- A contact's timeline also has the activities and stage changes of the deals where they are the main contact, each labelled with its deal.
- An activity with a follow-up date can be marked done, or not done again, from its timeline.

### Dashboard (6)

| Part | Shows |
| --- | --- |
| Headline figures | Revenue won this month, deals won this month, open pipeline, expected revenue |
| Line chart | Revenue won in each of the last 12 months |
| Bar chart | Deals won in each of the last 12 months |
| Pipeline visual | Total value and expected revenue at each open stage |
| Sales funnel | The value of the deals that reached each stage, from New to Won, and the share of it that moved on to the next stage |
| Follow-ups | Every one not done, with overdue first, then soonest first. Each links to its contact or deal and can be marked done here |
| Recent activity | The 10 latest activities and stage changes, each linked to its contact or deal |

- Won deals and revenue count in the month of their closing date. A month with none shows zero.
- In the funnel, a deal counts in the furthest open stage it has reached and every stage before it. A won deal counts in all of them and in Won. A lost or reopened deal doesn't count in Won.
- A follow-up is overdue when its date is before today. One due today is labelled "Today".

### Starting, resetting and sample data (1, 2)

- **Set up once, online:** install Node.js and uv, then run `npm install` and `uv sync`. `docs/STATUS.md` gives the steps.
- **Start:** `npm run dev`, then open `http://localhost:5173`. This works offline.
- **Reset:** `npm run seed` replaces all the data with the sample data.
- A new database is filled with the sample data. An existing one is never refilled, even if everything in it has been deleted.
- The sample has about 25 organizations in at least six industries, 50 contacts, 70 deals and 120 activities. Its dates are counted from the day it's loaded.
- It includes deals won in each of the last 12 months, some won and some lost in the last 30 days, at least three late deals, and follow-ups that are overdue, due today and due soon. Lost deals have a history that shows how far they got.

## Design

### How it fits together

The browser runs a React app that gets all its data from a JSON API. Vite serves the app and passes `/api` requests to FastAPI, which keeps the data in one SQLite file. Both listen only on this computer.

```text
Browser -> Vite :5173 -> /api -> FastAPI :8000 -> SQLite file
```

### Libraries

Versions are the latest as of 26 December 2026. All of them run on Node 24 or later and Python 3.12.

| For | Library |
| --- | --- |
| App and pages | React 19.3, TypeScript 7.1, Vite 8.4, React Router 8.5 |
| Loading and saving data | TanStack Query 5 |
| Tables | TanStack Table 9 |
| Charts | Recharts 3, with our own shape for the funnel's bands |
| Drag and drop | `@dnd-kit/react` 0.5.4, pinned exactly |
| Styling | Tailwind CSS 4 |
| Dialogs, menus and selects | Radix UI |
| Icons | Lucide |
| Fonts, kept in the app | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| API | FastAPI, Pydantic 2 |
| Database | SQLAlchemy Core 2.1 |
| Starting both together | concurrently |
| Tests | Vitest and Testing Library, pytest, Playwright Test |

Forms use the browser's own validation and React state, with no form library. The tables are created directly, with no migration tool, because the MVP's data can always be reset.

### Data

| Table | Columns |
| --- | --- |
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, name, email, phone, job_title, status, organization_id, created_at |
| `deals` | id, name, organization_id, contact_id, stage, value, probability, expected_close_on, closed_on, position, created_at |
| `activities` | id, type, contact_id or deal_id, description, happened_at, follow_up_on, done |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- **Two dates for a deal.** `expected_close_on` is never overwritten. `closed_on` is set only while the deal is Won or Lost. The app shows one "Close date", which is `closed_on` for a closed deal and `expected_close_on` for an open one. Reopening a deal clears `closed_on`, so nothing has to be remembered and put back.
- **The furthest stage is worked out** from `stage_changes` and the current stage, and isn't stored. A deal added straight into Lost counts only in New.
- **`position`** is the card's place in its column, counted from the top.
- **The database applies the delete rules** through its foreign keys: links to a deleted organization or contact are cleared, and activities and stage changes are deleted with their contact or deal.
- An activity belongs to exactly one contact or deal, which the database checks.
- `value` is in whole dollars. Moments are stored in UTC and shown in local time. Close and follow-up dates are plain dates.

### API

Everything is under `/api`.

| Path | Methods |
| --- | --- |
| `/organizations`, `/contacts`, `/deals` | GET all, POST |
| `/organizations/{id}`, `/contacts/{id}`, `/deals/{id}` | GET with linked records, PATCH, DELETE |
| `/deals/{id}/move` | POST with the new stage and the id of the card to sit above, or none for the end |
| `/contacts/{id}/timeline`, `/deals/{id}/timeline` | GET |
| `/activities` | POST |
| `/activities/{id}` | PATCH, DELETE |
| `/dashboard` | GET every figure and list on the dashboard |

- One backend function changes a deal's stage. Adding, editing and moving a deal all use it, so the rules can't drift apart. Each change is saved as a single transaction.
- Moving a card names the card below it instead of a row number, because older closed deals aren't on the board.
- When an edit changes the stage and also gives a probability or closing date, the given ones win, within the limits above.
- The API reports a missing record with 404 and invalid data with 422.

### Code layout

```text
package.json              the npm commands
pyproject.toml, uv.lock   the backend's libraries
backend/
  app.py                  creates the API
  db.py, tables.py        connection and tables
  schemas.py              what the API accepts and returns
  stages.py               stages, probabilities and the stage-change rules
  dashboard.py            the dashboard's figures
  seed.py                 the sample data and the reset
  routes/                 one file for each kind of record
  tests/
frontend/src/
  api/                    calls to the API and their types
  components/             table, dialog, form fields, badge, timeline
  pages/                  one folder for each section
  theme.css               the brand's colors and fonts
e2e/                      the browser tests
```

The database is `backend/data/accountable.db`, which git ignores. The `ACCOUNTABLE_DB` environment variable points the tests at one of their own.

### Look

From the brand skill, in light mode, for screens 1280 pixels wide and up.

- **Surfaces:** the page is `#F0F4F5`. Panels and cards are white and rounded, with no outline, no border on a single edge and no line across the top of the page. The pipeline's columns are the one exception to white: they use their stage's colors. Gradients are used sparingly, if at all.
- **Text:** Midnight `#073B4C` in Instrument Sans. Money, dates, percentages and counts are in JetBrains Mono. A number within a phrase, such as "6 deals", stays in Instrument Sans. Instrument Serif is only for the line beside the dashboard's heading.
- **Main buttons:** Sea Green with Midnight text. A Delete button in a dialog is Raspberry with bold white text.
- **Wording:** plain business English, with short labels and no exclamation marks. Money always has its currency, such as "$48,000", or "$48k" on a chart.
- **Late and overdue** use Raspberry with a word beside it, so color is never the only signal.

| Used for | Color | Pale tint | Darkened for small text | Contrast on white |
| --- | --- | --- | --- | --- |
| New | `#06D6A0` | `#D2F6EB` | `#047A5C` | 5.33 |
| Qualified | `#FFC145` | `#FFEECA` | `#8A5A00` | 5.93 |
| Proposal | `#F78C6B` | `#FDE2D9` | `#B0431E` | 5.73 |
| Negotiation | `#118AB2` | `#D0E8F0` | `#0C6A89` | 6.11 |
| Won | `#073B4C` | `#CDD8DB` | Not needed | |
| Lost and secondary text | `#4F6B75` | `#DFE6E9` | Not needed | 5.69 |
| Late and overdue | `#EF476F` | `#FDE4EA` | `#C01F4A` | 5.94 |

### Layout

The project's owner chose from three mockups on December 26, 2026, and asked for parts of two of them to be combined. The build follows `docs/mockups/4-day-book-board.html`, which has a screenshot of each page beside it. Mockups 1 to 3 are kept only as a record.

| Part | Comes from | The owner's feedback |
| --- | --- | --- |
| Dashboard and navigation | Mockup 2, Day book | Chosen |
| Pipeline board | Mockup 3, Skyline | Preferred to mockup 2's board |
| Sales funnel | New | Replaces mockup 2's steps: a funnel that runs from top to bottom, with a bit more design to it |

- **Navigation** runs down the left side, with an icon above each name. The current section's icon is on Sea Green.
- **The dashboard's heading** is today's date. Beside it, a line in Instrument Serif says how many follow-ups are overdue and due today, or that there are none.
- **The dashboard has three columns:** what has happened, where things stand and what to do next.
  - **Left:** recent activity, grouped by day, with the day's number large.
  - **Middle:** the headline figures, the open pipeline by stage, revenue and deals won, and the sales funnel, in that order.
  - **Right:** the follow-ups, each with its day's number large. Overdue ones are in Raspberry, today's are on Sea Green, and a circle marks one done.
- **Open pipeline by stage** is one bar for each open stage: the pale part is the total value and the solid part the expected revenue.
- **Revenue and deals won** share one panel, with the line chart above the bar chart and one row of months under both.
- **The sales funnel** narrows from New at the top to Won at the bottom.
  - Each stage is a band in its own color, with its name and value inside. A label that doesn't fit goes beside its band.
  - The top of each band is as wide as the stage's value. One smooth curve runs down each side, and Won is the straight spout.
  - Thin lines lead from the joins to the share of the value that moved on, such as "87% moved on". A stage with no value has no share.
- **The pipeline board** has a column for each stage, all the same height. A solid header holds the stage's name and total value, and the pale column below holds the number of deals, the expected revenue, a plus button to add a deal and the cards.
- **Each card's block** sits along its bottom edge. Its width is the deal's value compared with the largest on the board, and it's filled from the bottom up to the probability of close. A won deal's block is full and a lost deal's is empty.
- **In windows narrower than 1400 pixels,** the headline figures sit two by two.

## Testing

- **Backend, pytest:** the stage-change rules, delete rules, card order, dashboard figures and sample data.
- **Frontend, Vitest:** the tables' search, sort and filter, the board's totals, late and overdue labels, and forms.
- **End to end, Playwright in Chrome:** each success criterion from 1 to 6, including a refresh and a restart, with no errors in the browser's console.
- **By eye:** criteria 7 and 8. The project's owner approves the mockup, then every finished screen.

Tests that depend on the date set it themselves, so they give the same result on any day.

## Not in the MVP

Everything the intent leaves out, plus paging, undo, bulk edits and saved filters.
