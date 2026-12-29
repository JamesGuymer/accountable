# Spec: Accountable

This file describes the whole product as it stands today: what it does, how it looks and how it's built. It's the authority on all three, and each change to the product updates it. `docs/TECH_STACK.md` has the stack.

From Requirements on, every statement has an ID, such as `TAB-4`, for plans and reviews to refer to. IDs don't change: a new statement takes the next number in its group, and a removed one's number isn't used again.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies it deals with, who its contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM for one person, running on their own computer. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use, with a dashboard that's visually stunning.

It's for one salesperson, who uses it every day. The rest of the sales team joins later. In practice it's for demonstration and learning, with the sample data, and it doesn't hold real customer data. It isn't connected to any other system.

It has five sections:

- **Dashboard:** how sales are going at a glance, and the follow-ups to do.
- **Organizations:** the companies we do business with.
- **Contacts:** the people we deal with, each with a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deals:** the potential sales, each with a stage, a value and a close date.
- **Pipeline:** the deals as cards on a board, with one column for each stage.

An organization has many contacts and many deals. A deal can have one organization and one main contact. An activity is a note, call or email logged on a contact or a deal, and can have a follow-up date.

The dashboard, the pipeline board, quick record keeping and reliable follow-ups matter equally: none is to be traded away for another.

## Requirements

### Everywhere

- `ALL-1` A navigation bar links to Dashboard, Organizations, Contacts, Deals and Pipeline. The app opens on the dashboard.
- `ALL-2` Every change is saved to the database as it's made, and survives a refresh and a restart. The one exception is the choice of light or dark mode, which the browser keeps (`ALL-8`).
- `ALL-3` If a change can't be saved, the app says so and shows the last saved data. A form that fails keeps what was typed.
- `ALL-4` A screen, table, column or timeline with nothing in it says so and offers the way to add something.
- `ALL-5` "Today" is the date on the computer Accountable runs on. A page left open overnight moves on to the new day by itself.
- `ALL-6` A page that can't load says why and offers to try again. An address with no page, or whose record no longer exists, says so and offers a way back.
- `ALL-7` A toggle on every page switches the whole app between light and dark mode at once, including charts, dialogs and messages. The app starts in light mode, whatever the device's own setting.
- `ALL-8` The browser remembers the mode, so it survives a refresh and a restart. A page opened in dark mode never shows light mode first. `npm run seed` doesn't change the mode, and another browser starts in light mode.

### Tables: Organizations, Contacts and Deals

| ID | Table | Columns | First sorted by |
| --- | --- | --- | --- |
| TAB-1 | Organizations | Name, industry, website, contacts, open deals | Name |
| TAB-2 | Contacts | Name, organization, job title, email, phone, status | Name |
| TAB-3 | Deals | Name, organization, main contact, stage, value, probability, close date | Close date, latest first |

- `TAB-4` The search box filters as you type, ignoring case, across every column shown. It looks for text as the screen shows it, such as "$48,000".
- `TAB-5` Clicking a heading sorts by it, and clicking again reverses the order. Stages sort in pipeline order, and statuses from lead to customer. Blanks go last either way.
- `TAB-6` Contacts can be filtered by all, lead, qualified or customer. The filter and the search work together.
- `TAB-7` An Add button opens a form. Each row has Edit and Delete, and clicking the name opens the record's page.
- `TAB-8` All the rows are on one page. The tables stay quick at 500 records, so there is no paging.
- `TAB-9` When nothing matches the search or the filter, the table says so and offers to clear them.

### Record pages

- `PAGE-1` **Organization:** its details, contacts and deals.
- `PAGE-2` **Contact:** its details, organization, the deals where they are the main contact, and a timeline.
- `PAGE-3` **Deal:** its details, organization, main contact and a timeline.
- `PAGE-4` Every page has Edit and Delete. Contact and deal pages also have Log activity.
- `PAGE-5` Every linked record shown can be clicked to open it.
- `PAGE-6` A page's lists of contacts and deals each have an Add button, which opens the form with this record already chosen.
- `PAGE-7` A detail with nothing in it reads "Not set".

### Adding and editing

| ID | Record | Required | Optional |
| --- | --- | --- | --- |
| EDIT-1 | Organization | Name | Website, industry, notes |
| EDIT-2 | Contact | Name, status (starts as Lead) | Email, phone, job title, organization |
| EDIT-3 | Deal | Name, stage (starts as New), value | Organization, main contact, probability (starts as the stage's), expected close date |
| EDIT-4 | Activity | Type, description, when it happened (starts as now) | Follow-up date, done |

- `EDIT-5` A deal's value is in whole US dollars, from zero to $1,000,000,000, and its probability is a whole number from 0 to 100.
- `EDIT-6` Choosing a deal's main contact fills in their organization if the deal has none. The two can differ: an organization that was filled in follows a change of contact, and one chosen by hand stays.
- `EDIT-7` Duplicate names and emails are allowed. Where a contact is chosen from a list, their organization is shown beside their name to tell them apart.
- `EDIT-8` Spaces around text are removed, and required text can't be only spaces.
- `EDIT-9` An edit saves only the fields that were changed, so a form opened a while ago can't undo a change made in another window.
- `EDIT-10` Clicking outside an open form does nothing, so typing isn't lost. Escape and Cancel close it.
- `EDIT-11` The deal form shows the chosen stage's probability at once, with an expected close date for an open stage or a closing date for Won or Lost. Going back to the deal's own stage before saving brings back its own probability and closing date.
- `EDIT-12` A website opens in a new tab, and can be typed without `https://`. Only web addresses become links.

### Deleting

`DEL-1` A dialog names the record and says exactly what will happen, with counts, for example: "Delete Northwind Foods? Its 3 contacts and 2 deals will stay, with no organization set."

| ID | Deleting | Keeps | Also deletes |
| --- | --- | --- | --- |
| DEL-2 | Organization | Its contacts and deals, with no organization | Nothing |
| DEL-3 | Contact | Its deals, with no main contact | Activities logged on the contact |
| DEL-4 | Deal | Its organization and contact | Activities logged on the deal and its stage changes |
| DEL-5 | Activity | The contact or deal | Nothing |

`DEL-6` Deleting a record from its own page goes back to its table.

### Changing a deal's stage

`STG-1` The same rules apply whether the card is dragged or the deal is edited.

`STG-2` Each stage has a usual probability of close:

| Stage | Usual probability |
| --- | --- |
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

- `STG-3` The deal takes the new stage's probability. One set by hand lasts until the next change of stage. For Won and Lost it can't be changed.
- `STG-4` An entry such as "Moved from Proposal to Negotiation" is added to the timeline.
- `STG-5` **Moving to Won or Lost** sets the closing date to today. It can be edited, but not to a future date.
- `STG-6` **Moving to Won** also makes the main contact a customer.
- `STG-7` **Moving back to an open stage** removes the closing date, so the expected close date applies again. The contact's status doesn't change.
- `STG-8` A deal added straight into Won or Lost follows the same rules, but has no "Moved" entry.
- `STG-9` A deal is **late** when it's open and its expected close date is before today. A deal due today isn't late.

### Pipeline

- `PIPE-1` There are six columns, in stage order. A card shows the deal's name, organization, value and close date, a Late badge if it's late, and a block that shows its value and probability.
- `PIPE-2` A card can be dropped anywhere in any column, and stays there after a refresh.
- `PIPE-3` Cards can also be moved with the keyboard. Escape puts a card back.
- `PIPE-4` Each column has an Add button, which opens the deal form at that stage.
- `PIPE-5` New deals, and deals whose stage was changed by editing, go to the top of their column.
- `PIPE-6` The top of the board shows the total value and expected revenue of all open deals. Expected revenue is value times probability.
- `PIPE-7` Each open column shows its number of deals, total value and expected revenue. Won and Lost show their number and total value.
- `PIPE-8` Won and Lost show, and add up, only the deals closed in the last 30 days, counting today, and are labelled "Last 30 days".
- `PIPE-9` Every figure changes as soon as the card is dropped, without waiting for the save. If the save fails, the card goes back.
- `PIPE-10` Clicking a card's name opens the deal. Dragging it by the name moves the card.
- `PIPE-11` An expected revenue is added up first and then rounded once to a whole dollar, with halves up, on the board and the dashboard. So the columns' figures, added together, can differ from the board's total by a dollar or two.

### Activities and timelines

- `ACT-1` An activity is a note, call or email on one contact or one deal.
- `ACT-2` Timelines are newest first and mix activities with stage changes. Activities can be edited and deleted, and stage changes can't.
- `ACT-3` A contact's timeline also has the activities and stage changes of the deals where they are the main contact, each labelled with its deal.
- `ACT-4` An activity with a follow-up date can be marked done, or not done again, from its timeline.
- `ACT-5` Without a follow-up date there is nothing to mark done, so removing the date clears it.

### Dashboard

| ID | Part | Shows |
| --- | --- | --- |
| DASH-1 | Headline figures | Open pipeline, expected revenue, revenue won this month, deals won this month |
| DASH-2 | Line chart | Revenue won in each of the last 12 months, including this one |
| DASH-3 | Bar chart | Deals won in each of the last 12 months, including this one |
| DASH-4 | Pipeline visual | Total value and expected revenue at each open stage |
| DASH-5 | Sales funnel | The value of the deals that reached each stage, from New to Won, and the share of it that moved on to the next stage. It covers every deal, however old |
| DASH-6 | Follow-ups | Every one not done, with overdue first, then soonest first. Each links to its contact or deal and can be marked done here |
| DASH-7 | Recent activity | The 10 latest activities and stage changes, each linked to its contact or deal. An activity dated in the future waits until then |

- `DASH-8` Won deals and revenue count in the month of their closing date. A month with none shows zero.
- `DASH-9` In the funnel, a deal counts in the furthest open stage it has reached and every stage before it. A won deal counts in all of them and in Won. A lost or reopened deal doesn't count in Won.
- `DASH-10` A follow-up is overdue when its date is before today. One due today is labelled "Today".

### Starting, resetting and sample data

- `RUN-1` **Set up once, online:** install Node.js and uv, then run `npm install` and `uv sync`. `docs/STATUS.md` gives the steps.
- `RUN-2` **Start:** `npm run dev`, then open `http://localhost:5200`. This works offline.
- `RUN-3` **Reset:** `npm run seed` replaces all the data with the sample data, even while the app is running.
- `RUN-4` A new database is filled with the sample data. An existing one is never refilled, even if everything in it has been deleted.
- `RUN-5` The sample has about 25 organizations in at least six industries, 50 contacts, 70 deals and 120 activities. Its dates are counted from the day it's loaded.
- `RUN-6` It includes deals won in each of the last 12 months, some won and some lost in the last 30 days, at least three late deals, and follow-ups that are overdue, due today and due soon. Lost deals have a history that shows how far they got.
- `RUN-7` The commands are the same on Mac, Linux and Windows.

## Design

### Decisions

Choices that shape the design. The sections after this one have the detail.

- `DEC-1` **Stage colors:** the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean). Won is Midnight in light mode and Sea Mist in dark mode, where Midnight would almost disappear. Lost is a muted grey-blue. Raspberry is only for late, overdue and Delete.
- `DEC-2` **Readable text:** in both modes, small text has a contrast of at least 4.5 to 1 with what's behind it, and large or bold text at least 3 to 1. White on Cerulean or Raspberry is only for large or bold text, because the contrast is too low when small. Small badges use a pale tint with a darkened version of the color or, in dark mode, a deep tint with a lightened version.
- `DEC-3` **Reopened deals in the funnel:** a deal counts in Won only while it is won. Once reopened, it counts up to its furthest open stage.
- `DEC-4` **Drag and drop:** `@dnd-kit/react`, pinned to an exact version because it hasn't reached version 1.
- `DEC-5` **Deal values:** whole US dollars, with no cents.
- `DEC-6` **Dashboard period:** the monthly charts cover the last 12 months including this one. The funnel covers every deal.
- `DEC-7` **Layout:** on December 26, 2026 the project's owner chose the dashboard of mockup 2 and the pipeline board of mockup 3, which they preferred to mockup 2's, with a new top-down funnel in place of mockup 2's steps.
- `DEC-8` **Remembering the mode:** the browser keeps it, because it's a display preference, and the database is for the business's records. The page can then be drawn in the right mode without waiting for the API.

### How it fits together

`ARCH-1` The browser runs a React app that gets all its data from a JSON API. Vite serves the app and passes `/api` requests to FastAPI, which keeps the data in one SQLite file. Both listen only on this computer.

```text
Browser -> Vite :5200 -> /api -> FastAPI :8000 -> SQLite file
```

- `ARCH-2` The API answers only requests addressed to `localhost` or `127.0.0.1`.
- `ARCH-3` The browser sends one save at a time, in order, and loads what's on screen again after each one. A load that fails because the server isn't answering is tried twice more. Neither waits for the internet.
- `ARCH-4` The mode is kept in the browser's local storage, and is applied before the page is first drawn.

### Libraries

`LIB-1` Versions are the latest as of 26 December 2026. All of them run on Python 3.12 and on Node 24.15 or later, which jsdom needs for the frontend's unit tests.

`LIB-2` The libraries:

| For | Library |
| --- | --- |
| App and pages | React 19.3, TypeScript 7.1, Vite 8.4, React Router 8.5 |
| Loading and saving data | TanStack Query 5 |
| Tables | TanStack Table 9 |
| Charts | Recharts 3, with our own shape for the funnel's bands |
| Drag and drop | `@dnd-kit/react` 0.5.4, pinned exactly |
| Styling | Tailwind CSS 4 |
| Dialogs and selects | Radix UI |
| Icons | Lucide |
| Fonts, kept in the app | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| API | FastAPI, Pydantic 2, uvicorn |
| Database | SQLAlchemy Core 2.1 |
| Starting both together | concurrently |
| Tests | Vitest and Testing Library with jsdom, pytest with httpx2, Playwright Test with tree-kill |
| Checks | Prettier, ESLint, ruff, ty and gitleaks, with lefthook to run them before each commit |

`LIB-3` Forms use the browser's own validation and React state, with no form library. The tables are created directly, with no migration tool, because the data can always be reset.

### Data

`DATA-1` There are five tables:

| Table | Columns |
| --- | --- |
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, name, email, phone, job_title, status, organization_id, created_at |
| `deals` | id, name, organization_id, contact_id, stage, value, probability, expected_close_on, closed_on, position, created_at |
| `activities` | id, type, contact_id or deal_id, description, happened_at, follow_up_on, done |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- `DATA-2` **Two dates for a deal.** `expected_close_on` is never overwritten. `closed_on` is set only while the deal is Won or Lost. The app shows one "Close date", which is `closed_on` for a closed deal and `expected_close_on` for an open one. Reopening a deal clears `closed_on`, so nothing has to be remembered and put back.
- `DATA-3` **The furthest stage is worked out** from `stage_changes` and the current stage, and isn't stored. A deal added straight into Lost counts only in New.
- `DATA-4` **`position`** is the card's place in its column, counted from the top.
- `DATA-5` **The database applies the delete rules** through its foreign keys: links to a deleted organization or contact are cleared, and activities and stage changes are deleted with their contact or deal.
- `DATA-6` An activity belongs to exactly one contact or deal, which the database checks.
- `DATA-7` `value` is in whole dollars. Moments are stored in UTC and shown in local time. Close and follow-up dates are plain dates.
- `DATA-8` **Saves take turns.** Each one is a single transaction that waits for the one before it, and is finished before the API answers.

### API

`API-1` Everything is under `/api`.

| Path | Methods |
| --- | --- |
| `/organizations`, `/contacts`, `/deals` | GET all, POST |
| `/organizations/{id}` | GET with its contacts and deals, PATCH, DELETE |
| `/contacts/{id}` | GET with their deals, PATCH, DELETE |
| `/deals/{id}` | GET, PATCH, DELETE |
| `/deals/{id}/move` | POST with the new stage and the id of the card to sit above, or none for the end |
| `/contacts/{id}/timeline`, `/deals/{id}/timeline` | GET |
| `/activities` | POST |
| `/activities/{id}` | PATCH, DELETE |
| `/dashboard` | GET every figure and list on the dashboard |

- `API-2` One backend function changes a deal's stage. Adding, editing and moving a deal all use it, so the rules can't drift apart. The board applies the same rules in the browser to show a move at once, until the saved deals replace it.
- `API-3` Moving a card names the card below it instead of a row number, because older closed deals aren't on the board.
- `API-4` When an edit changes the stage and also gives a probability or closing date, the given ones win, within the limits above.
- `API-5` The API reports a missing record with 404. Invalid data, including a link to a record that doesn't exist, is a 422.
- `API-6` A PATCH changes only the fields it's sent.

### Code layout

`CODE-1` The files are laid out as below. A later part of the business, such as ERP, gets its own folder beside `crm/`. Nothing is built for it now.

```text
package.json              the npm commands
pyproject.toml, uv.lock   the backend's libraries
backend/
  app.py                  creates the API
  db.py                   the database connection
  seed.py                 the sample data and the reset
  crm/                    everything about customers and sales
    organizations.py, contacts.py, deals.py, activities.py
                          the routes and queries for each kind of record
    tables.py             the five tables
    schemas.py            what the API accepts and returns
    stages.py             stages, probabilities and the stage-change rules
    timeline.py           timelines and recent activity
    dashboard.py          the dashboard's figures and its route
  tests/
frontend/src/
  App.tsx                 the pages and their addresses
  api/                    calls to the API and their types
  components/             table, dialog, form fields, badge, timeline
  lib/                    dates, money, stages and other small helpers
  pages/                  one folder for each section
  theme.css               the brand's fonts, and its colors in both modes
e2e/                      the browser tests
```

`CODE-2` The database is `backend/data/accountable.db`, which git ignores. Three environment variables let the tests run beside the real app: `ACCOUNTABLE_DB` for the database, `UVICORN_PORT` for the API's port and `ACCOUNTABLE_WEB_PORT` for Vite's.

`CODE-3` Every color is a token in `theme.css`, which sets its value for each mode. Components use the tokens, with no colors of their own and no special cases for dark mode.

### Look

`LOOK-1` The look follows the brand skill, which takes priority over any general design guidance. It has a light mode and a dark mode, for screens 1280 pixels wide and up. Where a statement names no mode, it's for both.

- `LOOK-2` **Surfaces:** in light mode the page is `#F0F4F5`, with white panels and cards. In dark mode the page is `#04232E`, with black ones, `#000000`. Panels and cards are rounded, with no outline, no border on a single edge and no line across the top of the page. The pipeline's columns are the one exception to white and black: they use their stage's colors. Gradients are used sparingly, if at all.
- `LOOK-3` **Text:** Midnight `#073B4C` in light mode and Sea Mist `#CDD8DB` in dark mode, in Instrument Sans. Money, dates, percentages and counts are in JetBrains Mono. A number within a phrase, such as "6 deals", stays in Instrument Sans. Instrument Serif is only for the line beside the dashboard's heading.
- `LOOK-4` **Main buttons:** Sea Green with Midnight text. A Delete button in a dialog is Raspberry with bold white text.
- `LOOK-5` **Wording:** plain business English, with short labels and no exclamation marks. Money always has its currency, such as "$48,000", or "$48k" on a chart.
- `LOOK-6` **Late and overdue** use Raspberry with a word beside it, so color is never the only signal.

`LOOK-7` The colors in light mode:

| Used for | Color | Pale tint | Darkened for small text | Contrast on white |
| --- | --- | --- | --- | --- |
| New | `#06D6A0` | `#D2F6EB` | `#047A5C` | 5.33 |
| Qualified | `#FFC145` | `#FFEECA` | `#8A5A00` | 5.93 |
| Proposal | `#F78C6B` | `#FDE2D9` | `#B0431E` | 5.73 |
| Negotiation | `#118AB2` | `#D0E8F0` | `#0C6A89` | 6.11 |
| Won | `#073B4C` | `#CDD8DB` | Not needed | |
| Lost and secondary text | `#4F6B75` | `#DFE6E9` | Not needed | 5.69 |
| Late and overdue | `#EF476F` | `#FDE4EA` | `#C01F4A` | 5.94 |

`LOOK-8` A contact's status badge borrows a stage's colors: Negotiation's for Lead, Qualified's for Qualified and New's for Customer.

`LOOK-9` The colors in dark mode. Only Won's main color differs from light mode:

| Used for | Color | Deep tint | Lightened for small text | Contrast on black | Contrast on the deep tint |
| --- | --- | --- | --- | --- | --- |
| New | `#06D6A0` | `#023E2E` | `#6AE6C6` | 13.75 | 7.94 |
| Qualified | `#FFC145` | `#443312` | `#FFDA8F` | 15.68 | 9.07 |
| Proposal | `#F78C6B` | `#4F2D22` | `#FABAA6` | 12.64 | 7.30 |
| Negotiation | `#118AB2` | `#073B4C` | `#70B9D1` | 9.55 | 5.49 |
| Won | `#CDD8DB` | `#3C4041` | Not needed | 14.44 | 7.21 |
| Lost and secondary text | `#4F6B75` | `#222F33` | `#8FA3AB` | 7.99 | 5.25 |
| Late and overdue | `#EF476F` | `#611D2D` | `#F591A9` | 9.51 | 5.52 |

- `LOOK-10` **Tints:** wherever this file calls part of the screen pale, dark mode uses the deep tint.
- `LOOK-11` **Text on a color** is the same in both modes: Midnight on Sea Green, Marigold and Coral, and white on Cerulean, Raspberry and Lost's grey-blue. On Won it's white in light mode and Midnight in dark mode.
- `LOOK-12` **Dialogs and the lists of choices they open** are white in light mode and Midnight in dark mode, where a black one would have no visible edge against the black panels behind it.
- `LOOK-13` **Messages about a failed save, the figures shown by pointing and the chosen status filter** are Midnight with white text in light mode, and Sea Mist with Midnight text in dark mode.
- `LOOK-14` **The line and bar charts** are drawn in the main text's color.
- `LOOK-15` **The browser's own parts,** such as date pickers and scrollbars, follow the mode too.

### Layout

`LAY-1` `docs/mockups/4-day-book-board.html` shows the dashboard and the pipeline as designed, with a screenshot of each beside it, in light mode only. If it and this file disagree, this file wins. Mockups 1 to 3 are kept only as a record.

- `LAY-2` **Navigation** runs down the left side, with an icon above each name. The current section's icon is on Sea Green.
- `LAY-3` **The dashboard's heading** is today's date. Beside it, a line in Instrument Serif says how many follow-ups are overdue and due today, such as "Three follow-ups are overdue and one is due today." It leaves out whichever there are none of, and says so if there are neither. Numbers are words up to nine.
- `LAY-4` **The dashboard has three columns:** what has happened, where things stand and what to do next.
  - `LAY-5` **Left:** recent activity, grouped by day, with the day's number large.
  - `LAY-6` **Middle:** the headline figures, the open pipeline by stage, revenue and deals won, and the sales funnel, in that order.
  - `LAY-7` **Right:** the follow-ups, each with its day's number large. Overdue ones are in Raspberry, today's are on Sea Green, and a circle marks one done.
- `LAY-8` **Open pipeline by stage** is one bar for each open stage: the pale part is the total value and the solid part the expected revenue.
- `LAY-9` **Revenue and deals won** share one panel, with the line chart above the bar chart and one row of months under both.
- `LAY-10` **The sales funnel** narrows from New at the top to Won at the bottom.
  - `LAY-11` Each stage is a band in its own color, with its name and value inside. A label that doesn't fit goes to the right of its band, in the main text's color.
  - `LAY-12` The top of each band is as wide as the stage's value. One smooth curve runs down each side, and Won is the straight spout.
  - `LAY-13` Thin lines lead from the joins to the share of the value that moved on, such as "87% moved on". A stage with no value has no share.
- `LAY-14` **The pipeline board** has a column for each stage, all the same height. A solid header holds the stage's name and total value, and the pale column below holds the number of deals, the expected revenue, a plus button to add a deal and the cards.
- `LAY-15` **Each card's block** sits along its bottom edge. Its width is the deal's value compared with the largest on the board, and it's filled from the bottom up to the probability of close. A won deal's block is full and a lost deal's is empty.
- `LAY-16` **In windows narrower than 1400 pixels,** the headline figures sit two by two.
- `LAY-17` **Pointing at** a chart, a pipeline bar, a funnel band or a card's block shows its figures.
- `LAY-18` **A record's page** has its details on the left, and its timeline or linked records on the right. A contact's deals are under their details.
- `LAY-19` **The toggle for light and dark mode** is in the navigation, below Pipeline and in the same style as the links. It shows the mode it switches to: a moon and "Dark" in light mode, and a sun and "Light" in dark mode.

## Testing

- `TEST-1` **Backend, pytest:** the records and links, stage-change rules, delete rules, card order, timelines, dashboard figures and sample data.
- `TEST-2` **Frontend, Vitest:** the tables' search, sort and filter, the board's totals, the funnel's shape, late and overdue labels, timelines, dialogs, forms and pages.
- `TEST-3` **End to end, Playwright in Chrome:** starting, restarting and resetting, every section, the record pages and timelines, dark mode and that it's remembered after a reload, an empty app and a salesperson's day from start to finish, with no errors in the browser's console.
- `TEST-4` **By eye:** passing tests is necessary, but it isn't enough. Each new or changed screen is used in both modes in a real browser the way a salesperson would, with no errors in the console, and the project's owner has the final say on how it looks.

`TEST-5` Unit tests that depend on the date set it themselves, so they give the same result on any day. The end-to-end tests use the real date, and count their dates from today.

## Not in the product

`OUT-1` Accountable has none of these today:

- Sign-in, user accounts, several people sharing the same data, or a record of who did what
- Use from anywhere but the computer it runs on
- Backups or other protection for real customer data
- A layout for phones, or following the device's own dark mode setting
- AI features
- Email, calendar or phone integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- Tags, custom fields or changes to the pipeline's stages
- Importing or exporting data
- Paging, undo, bulk edits or saved filters
