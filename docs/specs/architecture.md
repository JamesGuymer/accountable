# Spec: Architecture

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

## How it fits together

`ARCH-1` The browser runs a React app that gets all its data from a JSON API, and signs in with Supabase Auth. It runs in two ways (`DEC-9`). In the shared app, FastAPI serves the built frontend and the API, and keeps the data in Postgres on Supabase. In the local copy, Vite serves the app and passes `/api` and `/auth` requests to FastAPI, which keeps the data in one SQLite file and stands in for Supabase's sign-in.

```text
The shared app, with npm start or on Render:
Browser -> FastAPI -> the built frontend, and /api -> Postgres on Supabase
Browser -> Supabase Auth, to sign in

The local copy, with npm run dev:
Browser -> Vite :5200 -> /api and /auth -> FastAPI :8000 -> SQLite file
```

- `ARCH-2` The local copy and `npm start` listen only on this computer. The API answers only requests addressed to `localhost` or `127.0.0.1` and, on Render, to the service's own address.
- `ARCH-3` The browser sends one save at a time, in order, and loads what's on screen again after each one. A load that fails because the server isn't answering is tried twice more. Neither waits for the internet.
- `ARCH-4` The theme choice is kept in the browser's local storage, and its mode is applied before the page is first drawn. With System, the page follows the device's setting as it changes.
- `ARCH-5` **Signing in:** the browser signs in to Supabase Auth with the project's URL and publishable key, through Supabase's JavaScript client. The client keeps the session in the browser's local storage and renews its token before it runs out. The browser holds no other key.
- `ARCH-6` **Every request:** the browser sends the session's token with each API request. The backend checks its signature against the project's public keys, and its expiry, issuer and audience, then takes the person's id, email and display name from it. Nothing else in a request says who the person is. The backend fetches the keys from Supabase and keeps them for a few minutes at a time.
- `ARCH-7` **Serving the frontend:** in the shared app, FastAPI serves the built files, and the page itself for every address outside `/api`, so a refresh works on any page. It writes the project's URL and publishable key into the page as it serves it (`DEC-15`).
- `ARCH-8` **The local copy's sign-in:** in the local copy only, FastAPI also answers Supabase Auth's requests to sign in with a password, renew a token and sign out, for the made-up teammates (`AUTH-11`). It signs its tokens as Supabase does, with a key of its own, and the backend checks them in the same way. Vite passes these requests on, as it does `/api`.
- `ARCH-9` The local copy never reads `.env`. The tests' copy of it has its own database and ports (`CODE-2`).
- `ARCH-10` The shared app has no stand-in and no made-up teammates, and can't start without its three settings (`RUN-8`).
- `ARCH-11` **On Render** there is one instance of the service. It listens on the port Render gives it, and Render handles HTTPS.

## Libraries

`LIB-1` Versions are the latest as of 26 December 2026, or 30 December 2026 for the four libraries added with sign-in: Supabase's client, PyJWT, psycopg and Alembic. All of them run on Python 3.12 and on Node 24.15 or later, which jsdom needs for the frontend's unit tests.

`LIB-2` The libraries:

| For | Library |
| --- | --- |
| App and pages | React 19.3, TypeScript 7.1, Vite 8.4, React Router 8.5 |
| Loading and saving data | TanStack Query 5 |
| Tables | TanStack Table 9 |
| Charts | Recharts 3, with our own shape for the funnel's bands |
| Drag and drop | `@dnd-kit/react` 0.5.4, pinned exactly |
| Styling | Tailwind CSS 4 |
| Dialogs, selects and menus | Radix UI |
| Icons | Lucide |
| Fonts, kept in the app | Fontsource: Instrument Sans, Instrument Serif, JetBrains Mono |
| Signing in | Supabase's JavaScript client, `@supabase/supabase-js` 2 |
| API | FastAPI, Pydantic 2, uvicorn |
| Checking tokens | PyJWT 2, with cryptography for the signatures |
| Database | SQLAlchemy Core 2.1, with psycopg 3 for Postgres |
| Migrations | Alembic 1 |
| Starting both together | concurrently |
| Tests | Vitest and Testing Library with jsdom, pytest with httpx2, Playwright Test with tree-kill |
| Checks | Prettier, ESLint, ruff, ty and gitleaks, with lefthook to run them before each commit |

`LIB-3` Forms use the browser's own validation and React state, with no form library.

## Code layout

`CODE-1` The files are laid out as below. A later part of the business, such as ERP, gets its own folder beside `crm/`. Nothing is built for it now.

```text
package.json              the npm commands
pyproject.toml, uv.lock   the backend's libraries
render.yaml               the web service on Render
backend/
  app.py                  creates the API, and serves the built frontend
  settings.py             the shared app's three settings
  db.py                   the database connection
  auth.py                 checks a token and gives the signed-in person
  local_auth.py           the local copy's stand-in for Supabase's sign-in
  people.py               the users table, and who added and changed a record
  migrations/             the changes to the tables, in order
  seed.py                 the sample data and the reset
  crm/                    everything about customers and sales
    organizations.py, contacts.py, deals.py, activities.py
                          the routes and queries for each kind of record
    tables.py             the five tables of records
    schemas.py            what the API accepts and returns
    stages.py             stages, probabilities and the stage-change rules
    timeline.py           timelines and recent activity
    dashboard.py          the dashboard's figures and its route
    search.py             the search and its route
  tests/
frontend/src/
  App.tsx                 the pages and their addresses
  api/                    calls to the API and their types, and the session
  components/             table, dialog, form fields, badge, timeline, top bar, search box, user menu
  lib/                    dates, money, stages and other small helpers
  pages/                  one folder for each section, and one for the sign-in screen
  theme.css               the brand's fonts, and its colors in both modes
e2e/                      the browser tests
```

`CODE-2` The local copy's database is `backend/data/accountable.db`, which git ignores. Three environment variables let the tests run beside it: `ACCOUNTABLE_DB` for the database, `UVICORN_PORT` for the API's port and `ACCOUNTABLE_WEB_PORT` for Vite's. The shared app's settings are in `RUN-8`.

`CODE-3` Every color is a token in `theme.css`, which sets its value for each mode. Components use the tokens, with no colors of their own and no special cases for dark mode.
