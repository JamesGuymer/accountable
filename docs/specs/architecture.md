# Spec: Architecture

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

## How it fits together

`ARCH-1` The browser runs a React app that gets all its data from a JSON API. Vite serves the app and passes `/api` requests to FastAPI, which keeps the data in one SQLite file. Both listen only on this computer.

```text
Browser -> Vite :5200 -> /api -> FastAPI :8000 -> SQLite file
```

- `ARCH-2` The API answers only requests addressed to `localhost` or `127.0.0.1`.
- `ARCH-3` The browser sends one save at a time, in order, and loads what's on screen again after each one. A load that fails because the server isn't answering is tried twice more. Neither waits for the internet.
- `ARCH-4` The mode is kept in the browser's local storage, and is applied before the page is first drawn.

## Libraries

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

## Code layout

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
