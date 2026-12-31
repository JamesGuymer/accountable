# Plan: sign-in, search and a user menu

How to build what `intent.md`, beside this file, asks for. The spec already describes the product with this change in it. Read `docs/spec.md` and the area files it indexes first: they hold the rules, the wording and the layout, and this plan doesn't repeat them. IDs such as `AUTH-4` are the spec's.

## Files that change

The work is in eight parts. Every file belongs to exactly one part, so each part could be built by a different agent and no two would edit the same file. A part's unit tests are its own. Where a part uses another's work, it uses the names in these tables, and Order of work says when they're ready.

| Part | What it builds | Phases |
| --- | --- | --- |
| 1. Database | Postgres beside SQLite, and the migrations | 1 |
| 2. Sign-in, backend | The token check, and the local copy's stand-in for Supabase's sign-in | 1 |
| 3. App, deploy and docs | Puts the backend together. The shared app, Render, the libraries and the docs | 1, 2, 3 |
| 4. Records and search, backend | Who added and changed each record, then the search | 1, 2 |
| 5. Sign-in, frontend | The session, the sign-in screen and the token on every request | 1 |
| 6. Who added, frontend | The names on record pages, timelines and recent activity | 1 |
| 7. Top bar, frontend | The search box, then the user menu and the theme | 2, 3 |
| 8. End-to-end tests | Everything in `e2e/` | 1, 2, 3 |

These don't change: `crm/stages.py`, `crm/dashboard.py`, `e2e/fixtures.ts`, `.github/workflows/ci.yml` and the spec. `theme.css` changes only a comment that mentioned the toggle: the new screens use the tokens it has. If the build finds it must depart from the spec, the spec and this plan change with it.

### Part 1: database

| File | Change |
| --- | --- |
| `backend/db.py` | `open_postgres(url) -> Engine`, beside `open_engine(path)`, which stays as it is. It uses psycopg 3 whatever the string from Supabase starts with, keeps at most five connections with none over, and tests each before use. Each save starts by taking `pg_advisory_xact_lock`, called through `func`, so it isn't raw SQL (`DATA-8`, `DATA-9`) |
| `backend/migrations/__init__.py` | New. `migrate(connection)` brings the tables up to date with Alembic, inside the caller's transaction. `secure(*tables)` turns on row-level security in Postgres and does nothing in SQLite. `postgres_sql() -> str` is what the migrations would run on Postgres, printed by Alembic with no database, for the test of `DATA-11` |
| `backend/migrations/env.py` | New. Alembic's setup. It runs on the connection it's handed, and there's no `alembic.ini` |
| `backend/migrations/versions/0001_records.py` | New. The five tables as they were before sign-in, and their indexes, each created only if it isn't there (`DATA-10`). Then `secure` for the five and for Alembic's own `alembic_version` |
| `backend/seed.py` | `prepare(engine, now) -> bool`: in one save, it migrates, fills a database that had no tables, and in Postgres moves each table's id counter past the sample's ids. It returns whether it filled. `reset` migrates, empties the record tables and fills them again. The command resets the local copy, unless `DATABASE_URL` is in its environment: then it only calls `prepare` on that database and says what it did (`RUN-3`, `RUN-4`) |
| Tests | `test_db.py`, `test_seed.py` and a new `test_migrations.py` |

### Part 2: sign-in, backend

| File | Change |
| --- | --- |
| `backend/auth.py` | New. `Person`, with `id`, `email` and `name`, which is None without a display name. `token_check(keys, issuer)` gives a function from a token to a `Person`: it checks the signature with ES256 or RS256 only, and only with the one that the key itself is for, then the expiry, the issuer and the audience `authenticated`. `supabase_keys(url)` fetches the project's public keys with PyJWT's `PyJWKClient` and keeps them for five minutes. Keys that can't be fetched are `KeysUnavailable`, which is the server's own error and never a 401. `Me` is the dependency that gives a route its `Person`, or answers 401. `router` has `GET /me` |
| `backend/local_auth.py` | New. `TEAMMATES`, `PASSWORD` and `ISSUER`. `router` answers the requests below. `keys` is what `token_check` takes, and `token_for(teammate)` gives the tests a token |
| Tests | New: `test_auth.py`, `test_local_auth.py` |

The stand-in answers what Supabase's client sends (`ARCH-8`), and one request of our own:

| Request | Answer |
| --- | --- |
| `POST /auth/v1/token?grant_type=password` | A session as Supabase gives it: `access_token`, `refresh_token`, `token_type`, `expires_in`, `expires_at` and `user`. A wrong email or password is a 400 with `error_code` `invalid_credentials` |
| `POST /auth/v1/token?grant_type=refresh_token` | A new session |
| `POST /auth/v1/logout` | 204 |
| `GET /auth/teammates` | Ours: the three teammates' names and emails, and the made-up password, for the list on the sign-in screen (`AUTH-11`) |

### Part 3: app, deploy and docs

| File | Change |
| --- | --- |
| `backend/app.py` | `create_app()` is the local copy, as now, with the stand-in's `router` and its `keys`. `create_shared_app()` reads the settings, opens Postgres and calls `shared_app(engine, settings, dist)`, which the tests can build on SQLite. In both, every route under `/api` needs `Me`, FastAPI's documentation pages are off, and both call `prepare`. The shared app serves the built frontend from `frontend/dist`: its files under `/assets`, and for every other address outside `/api` the page, with the Supabase URL and publishable key written into it (`ARCH-7`). It also answers to Render's host name, from `RENDER_EXTERNAL_HOSTNAME` (`ARCH-2`). In Phase 2 it adds the search's `router` |
| `backend/settings.py` | New. `read_settings(environ) -> Settings` takes the three settings from the environment, and stops with one message that names every missing one (`RUN-8`) |
| `backend/tests/conftest.py` | `client` is signed in as Alex Rivera. `client_as(app, teammate)` is a client for anyone else. Each test's database is a copy of one that was migrated once. The three settings are removed from the environment of every test |
| `backend/tests/test_app.py`, `backend/tests/test_settings.py` | The tests under Proof. The second is new |
| `package.json`, `package-lock.json` | `npm start`: `npm run build -w frontend`, then `uv run --env-file .env uvicorn --factory backend.app:create_shared_app --port 5300` |
| `frontend/package.json` | `@supabase/supabase-js`, and a `build` script that runs `vite build`. Prettier skips whatever `.gitignore` lists, as ESLint does |
| `frontend/eslint.config.js` | Skips whatever `.gitignore` lists. Linting had failed on `dist`, which `npm start` builds, and on `coverage`, which the unit tests write and delete while `npm run check:quick` lints beside them |
| `pyproject.toml`, `uv.lock` | `pyjwt[crypto]`, `psycopg[binary]` and `alembic` |
| `render.yaml` | New. One free web service. It builds with `npm ci --include=dev --ignore-scripts`, `npm run build -w frontend` and `uv sync --locked --no-dev`, and starts uvicorn on `0.0.0.0` and `$PORT`, through `uv run --no-sync`. `PYTHON_VERSION`, `region` and `TZ` are set, the three settings are `sync: false`, and there's no health check path (`RUN-11`, `RUN-12`). `autoDeployTrigger` is `checksPass`, so a push to `main` is deployed once its CI run has passed (`RUN-13`) |
| `docs/STATUS.md` | Updated at the end of each phase. New steps for signing in to the local copy, the three settings, `npm start`, adding a person with a display name, resetting the shared data and Render |
| `docs/TECH_STACK.md` | Supabase, Render, `npm start` and the four libraries |
| `.claude/agents/ui-check.md` | Signs in as Alex Rivera from the list, checks the sign-in screen too, and changes the theme in the user menu |

### Part 4: records and search, backend

| File | Change |
| --- | --- |
| `backend/people.py` | New. The `users` table. `Saver` is a dependency for routes that save: it brings the person's row up to date from their token and gives their id (`DATA-12`). `with_names(query, table)` adds `added_by_name` and `changed_by_name`: the person's display name, or their email without one. `who_changed()` gives a table its two columns |
| `backend/crm/tables.py` | `added_by` and `changed_by` on the four tables |
| `backend/migrations/versions/0002_people.py` | New. Creates `users`, with `secure`, and adds the eight columns |
| `backend/crm/organizations.py`, `contacts.py`, `deals.py`, `activities.py` | Adding sets both columns, and an edit sets `changed_by`. So does moving a card. Deleting takes `Saver` too. The rows come with the two names |
| `backend/crm/timeline.py` | An activity's entry has `added_by_name` and `changed_by_name` (`API-9`) |
| `backend/crm/schemas.py` | The names below. `Id` stops at 2,147,483,647. In Phase 2, the search's shapes and `SearchText`, which is at least two characters without the spaces around it |
| `backend/crm/search.py` | New, in Phase 2. `search(connection, text) -> dict` and its `router` (`API-10`) |
| Tests | New: `test_people.py`, and `test_search.py` in Phase 2. `test_records.py` for the ids. `test_timeline.py` and `test_dashboard.py` needed no change, because neither compares a whole entry |

### Part 5: sign-in, frontend

| File | Change |
| --- | --- |
| `frontend/src/api/session.ts` | New, and the only file that uses Supabase's client. `signIn(email, password)`, which gives `wrong` or `unreachable` when it fails, and null when it works. `signOut()`, for this browser only, which also leaves a mark in local storage so that no tab takes it for a session that ended. `accessToken()`, which fails when Supabase can't be reached to renew the token. `endSession()`, for when the API refuses the token. `useSession()` says whether the session is loading, signed in or signed out, and whether it was ended. `isLocalCopy`, and `teammates()` |
| `frontend/src/api/client.ts` | Sends the token with each request. A 401 calls `endSession()`. A token that can't be renewed for now fails the request as unreachable, and the session stays |
| `frontend/src/api/queryClient.ts` | Its comment only: the server can now be on Render |
| `frontend/src/pages/signin/SignInPage.tsx` | New. The sign-in screen (`AUTH-2`, `AUTH-4`, `AUTH-7`, `LAY-23`, `LOOK-20`), with the teammates in the local copy |
| `frontend/src/App.tsx` | Draws nothing while the session loads, the sign-in screen at every address when signed out, and the pages when signed in. The address stays as it was, so signing in opens the page that was asked for (`AUTH-3`). Signing out empties everything that was loaded |
| `frontend/vite.config.ts` | Passes `/auth` to FastAPI, as it does `/api`. The unit tests must run at least 30% of the lines in each file, because the total hid that none ran `session.ts` |
| `frontend/src/setupTests.ts` | Every unit test gets a signed-in stand-in for `session.ts`, so the old tests need no change and only `session.test.ts` starts Supabase's client. In Phase 3 it also stands in for the device's own setting, which jsdom always gives as light, so a test can switch the device to dark |
| Tests | New: `SignInPage.test.tsx` and `session.test.ts`. `App.test.tsx` and `client.test.ts` |

### Part 6: who added, frontend

| File | Change |
| --- | --- |
| `frontend/src/api/types.ts` | The names below |
| `frontend/src/components/PersonName.tsx` | New. A name, or "Sample data" in the secondary text color (`LOOK-21`). An email can wrap after its @, and "Sample data" stays on one line, so the narrow column of recent activity doesn't split a word |
| `frontend/src/components/RecordPage.tsx` | Takes `addedBy` and `changedBy`, and ends the details with them (`LAY-24`) |
| `OrganizationPage.tsx`, `ContactPage.tsx`, `DealPage.tsx` | Pass the two names |
| `frontend/src/components/Timeline.tsx`, `pages/dashboard/RecentActivity.tsx` | Who added an activity, after its date or time. In recent activity the line can now take two lines, so its icon sits beside the first |
| `frontend/src/testTools.tsx` | The sample records have the two names. `show` leaves no wait between the tries of a failed load. In Phase 3, `serve` answers `/api/me` as Alex Rivera unless a test gives another answer, because every page now asks for it |
| Tests | `OrganizationPage.test.tsx`, `ContactPage.test.tsx`, `DealPage.test.tsx`, `Timeline.test.tsx` and `DashboardPage.test.tsx`. `OrganizationsPage.test.tsx` loses its three-second allowance |

### Part 7: top bar, frontend

| File | Change |
| --- | --- |
| `frontend/src/api/search.ts` | New, in Phase 2. The results' type and `useSearch(text)`, which waits for the pause and for two characters. It keeps the last results until the next arrive, and says whether they're for the text as it is now |
| `frontend/src/components/SearchBox.tsx` | New, in Phase 2. The box and its list (`FIND-1` to `FIND-9`, `LAY-21`, `LOOK-17`). Each result is a link. Enter opens the highlighted one only once the list is for the text as typed, so a fast typist can't open a result of the text before |
| `frontend/src/components/TopBar.tsx` | New, in Phase 2, with the search box. In Phase 3 it adds the user menu (`LAY-20`, `LOOK-16`) |
| `frontend/src/components/Shell.tsx` | The top bar above each page, in Phase 2. In Phase 3 the toggle leaves the navigation |
| `frontend/src/api/me.ts` | New, in Phase 3. `Me` and `useMe()` |
| `frontend/src/lib/initials.ts` | New, in Phase 3. `initials(name, email)` (`AUTH-10`) |
| `frontend/src/lib/mode.ts` | In Phase 3. `Theme` is `light`, `dark` or `system`. `currentTheme()` and `setTheme(theme)` take the place of `currentMode()` and `setMode(mode)`. With `system`, the mode follows the device as it changes (`ALL-7`) |
| `frontend/src/components/UserMenu.tsx` | New, in Phase 3. Radix's dropdown menu: the name and email, Theme and Sign out (`MENU-1` to `MENU-5`, `LAY-22`, `LOOK-18`, `LOOK-19`). Its button is named "User menu" for screen readers and tests, and shows the initials |
| `frontend/index.html` | In Phase 3, the script also turns `system` into the device's mode |
| `ModeToggle.tsx`, `ModeToggle.test.tsx` | Deleted in Phase 3 |
| Tests | New: `SearchBox.test.tsx`, then `UserMenu.test.tsx`, `initials.test.ts` and `mode.test.ts` |

### Part 8: end-to-end tests

| File | Change |
| --- | --- |
| `e2e/app.ts` | The app counts as started when `/api/dashboard` answers 401. `DATABASE_URL` is emptied in what the app and `npm run seed` are given. `signedInStorage` is where the setup saves the browser's storage: the computer's folder for temporary files, outside the repo, because the stand-in's token in it looks like a secret to gitleaks |
| `e2e/playwright.config.ts` | Two projects: `signin.setup.ts` runs first, and the rest start from the browser storage it saved |
| `e2e/signin.setup.ts` | New. Signs in as Alex Rivera through the form, once, and saves the browser's storage at `signedInStorage` |
| `e2e/forms.ts` | `load` sends a token, and a new `send(page, method, path, data)` does the same for saves. They get it from the stand-in's own sign-in request, once for each run. `signIn(page, email, password)` fills in the form, as Alex Rivera unless told otherwise, and `signInAs(page, name)` chooses a teammate from the list |
| `board.spec.ts`, `dashboard.spec.ts`, `empty.spec.ts`, `everyday.spec.ts`, `records.spec.ts`, `timeline.spec.ts` | Their direct API calls go through `send` |
| `start.spec.ts`, `restart.spec.ts` | The first also opens the sign-in screen. The second signs in on its own ports |
| `signin.spec.ts`, `people.spec.ts` | New, in Phase 1. In Phase 2 the first adds `/search` to the paths that refuse |
| `search.spec.ts` | New, in Phase 2 |
| `menu.spec.ts`, `mode.spec.ts` | In Phase 3 the first is new, and takes over the second's three tests. The second is deleted |

### What the API returns

`schemas.py` and the frontend's types use the same names.

| Shape | New fields |
| --- | --- |
| `OrganizationRow`, `ContactRow`, `DealRow` | `added_by_name` and `changed_by_name`, each a name or null for the sample data (`API-9`) |
| `TimelineEntry` | `added_by_name` and `changed_by_name`: null for the sample data and for a stage change |
| `Me`, from `/me` | `name`, which can be null, and `email` |
| `SearchResults`, from `/search?q=` | `organizations`, `contacts` and `deals`. Each has `results`, at most five of `id`, `name` and `detail`, and `total`, the number of matches |

### New libraries

The four in `LIB-2`, and no others. Each is the latest version on the day it's added.

| Library | The case for it |
| --- | --- |
| `@supabase/supabase-js` | It keeps the session, renews the token and signs out every tab (`AUTH-5`, `AUTH-6`). Writing that ourselves is where sign-in bugs come from |
| `pyjwt[crypto]` | Checks a token's signature, fetches and keeps Supabase's keys, and signs the stand-in's tokens. The extra brings `cryptography` |
| `psycopg[binary]` | SQLAlchemy's driver for Postgres. The binary build needs nothing compiled on Render |
| `alembic` | Runs the migrations (`DEC-14`). It's SQLAlchemy's own |

## Order of work

Three phases. Each leaves the app working and `npm run check` passing, so each is a good place to commit. The owner makes the commits.

In each step, write the tests under Proof first and watch them fail. Use `npm run check:quick` while working. Parts named together in a step can be built at the same time. One agent working alone takes them in the order written.

### Choices the spec leaves open

| Question | Choice |
| --- | --- |
| Which command runs which way | `npm run dev` starts `create_app`. `npm start` and Render start `create_shared_app`. No setting chooses (`DEC-9`) |
| Who reads `.env` | Only `npm start`, through uv's `--env-file`. The backend reads its environment and never a file, so the local copy and the tests can't pick the settings up. With no `.env` at all, uv stops with its own message, which names the file |
| How the page learns the URL and key | The shared app puts a script at the top of the page's head that sets `window.accountable`, written as JSON. A page without it is the local copy: it signs in at its own address and asks for the teammates |
| The made-up password | `accountable` |
| The stand-in's key | Worked out from a fixed number in `local_auth.py`. Signing in then lasts through a restart of the local copy, and there's no key file for gitleaks to find. Only the local copy trusts it |
| The stand-in's tokens | Last an hour, as Supabase's do |
| What a 401 says | `{"detail": "Sign in to carry on."}`, whatever the reason |
| When the sign-in service can't be reached | "The sign-in service isn't answering. Check your connection, then try again." |
| `added_by` and `changed_by` | Text columns that hold a user's id, with no foreign key. SQLite can't add one to a table that exists without rebuilding the table, and each save writes the person's row first, in the same transaction |
| A PATCH that sends no fields | Isn't a change, so it doesn't set `changed_by` |
| The largest id | 2,147,483,647, which is what Postgres's `integer` holds. A larger one is a 422, as one too large for SQLite is today |
| The search box, for screen readers and tests | A `combobox` named by its placeholder. A table's own box stays the only `searchbox` on a page, so the tests that look for one still find one |
| The pause before a search | 250 milliseconds |
| Two names that sort the same | The lower id first |
| The name in local storage | Still `accountable-mode`, now `light`, `dark` or `system`, so a browser that chose dark keeps it. Anything else is Light |
| A second window when the theme changes | It keeps its mode until it's reloaded, as now |
| `region` and `TZ` in `render.yaml` | `TZ` is `Europe/London`, this computer's zone. `region` is `frankfurt`. The Supabase project is in Ireland (`eu-west-1`), where Render has no region, and Frankfurt is the nearest of its five |
| Signing in for the end-to-end tests | Once, through the real form. Writing a session into the browser by hand would tie the tests to how Supabase's client stores it |

### Phase 1: sign-in and the database

Covers `AUTH-1` to `AUTH-5`, `AUTH-7` to `AUTH-11`, `WHO-1` to `WHO-7`, `PAGE-8`, `ACT-6`, `DASH-7`, `ALL-2`, `ALL-5`, `ALL-10`, `API-1`, `API-7` to `API-9`, `ARCH-1`, `ARCH-2`, `ARCH-5` to `ARCH-11`, `DATA-1`, `DATA-8` to `DATA-13`, `DEC-9` to `DEC-15`, `LIB-1`, `LIB-2`, `CODE-1`, `CODE-2`, `RUN-1` to `RUN-4`, `RUN-8` to `RUN-14`, `LAY-23`, `LAY-24`, `LOOK-3`, `LOOK-20`, `LOOK-21`, `OUT-1` and `TEST-5` to `TEST-7`.

1. **Part 3** adds the four libraries, with `uv add` and `npm install -w frontend`. Note the slowest unit tests before anything else changes: today they're 0.37 seconds in the backend and 1.03 in the frontend.
2. **Try what the rest stands on,** in a scratch folder outside the repo. If one fails, stop and change this plan before building on it.
   - Supabase's client signs in, renews its token and signs out against three routes of our own, given the page's own address as the project's URL.
   - On a copy of `backend/data/accountable.db`, Alembic's first migration keeps every row. A migration that fails leaves the file as it was. Alembic prints the Postgres statements with no database.
   - `npm run lint:gitleaks` passes a file with the made-up password and the key's number in it.
   - The project's `jwks.json` lists an ES256 or RS256 key. Its address comes from Supabase's MCP server, because Claude Code can't read `.env`.
3. **Parts 1, 2 and 5.** The old unit tests still pass. The end-to-end tests fail from here until step 5, because the frontend now asks for a sign-in that the backend doesn't have yet.
4. **Part 3** puts the local copy together in `app.py` and `conftest.py`. Every old backend test passes, signed in.
5. **Part 8** adds the sign-in setup, `signin.spec.ts`, and the changes to the helpers and the old specs. Every old end-to-end test passes, signed in.
6. **Parts 4 and 6** build who added and who changed. **Part 8** adds `people.spec.ts`.
7. **Part 3** builds the shared app: `settings.py`, `create_shared_app`, `npm start` and `render.yaml`.
8. **The owner runs `npm start`** and goes through With Supabase, by hand, under Proof. Until this step, nothing has run on Postgres.

**Done when** `npm run check` passes, step 8 has no failures, and the owner can sign in to both the local copy and the shared app. There's no Sign out yet: the tests end a session by emptying the browser's storage.

### Phase 2: search

Covers `FIND-1` to `FIND-9`, `API-1`, `API-10`, `DEC-16`, `ALL-9`, `LAY-20`, `LAY-21`, `LOOK-16` and `LOOK-17`.

1. **Parts 4 and 7.** Part 4 adds the shapes and `search.py`. Part 7 adds `search.ts`, the search box and the top bar, from the shape above.
2. **Part 3** adds the search's `router` to `app.py`. The tests of the route pass from here.
3. **Part 8** adds `search.spec.ts`.

**Done when** `npm run check` passes, and the box finds one of each kind on every page of the local copy.

### Phase 3: the user menu

Covers `MENU-1` to `MENU-5`, `AUTH-6`, `AUTH-9`, `AUTH-10`, `ALL-7` to `ALL-9`, `ARCH-4`, `DEC-8`, `LAY-20`, `LAY-22`, `LOOK-18`, `LOOK-19` and `TEST-1` to `TEST-4`. `LAY-19`, the toggle, has gone from the spec.

1. **Part 7** gives `mode.ts` its three themes and `index.html` its new script, then adds the initials, `me.ts` and the menu. The toggle is deleted.
2. **Part 8** adds `menu.spec.ts` and deletes `mode.spec.ts`.
3. **Part 3** updates `docs/STATUS.md`, `docs/TECH_STACK.md` and `ui-check.md`.
4. **Finish.** Go through By eye under Proof, in both modes, and run ui-check. Run `npm run check` twice, as criterion 1 asks. Run `render.yaml`'s build and start commands in a fresh clone. The owner runs `npm start` again and goes through the six success criteria.

**Done when** all six success criteria in `intent.md` are met and the owner approves the new screens.

## Risks

The riskiest step is Phase 1's step 8. The tests run on SQLite, so the code that only Postgres runs is first proved by hand, against the shared data.

| Risk | What we do about it |
| --- | --- |
| **Code that only Postgres runs has no test:** the lock on saves, the connection pool, row-level security and the id counters | It's kept to `open_postgres`, `secure` and one step of `prepare`. `test_migrations.py` reads the statements Alembic would send to Postgres. The rest is step 8, at the end of Phase 1 and not at the end of the change |
| **The sample data gives its own ids.** Postgres's counters would start at 1, and the first record anyone added would clash with a sample one | `prepare` moves each counter past the highest id. Step 8 adds a record straight after the first start |
| **A table without row-level security can be read by anyone with the publishable key** (`DEC-13`) | A migration that creates a table calls `secure`. `test_migrations.py` fails for any table without it, and Supabase's security advisor is run after step 8 |
| **The token check lets in a token it shouldn't** | Only ES256 and RS256 are accepted, and the expiry, issuer and audience are required. `test_auth.py` tries each kind of bad token, including one signed with the public key as a shared secret |
| **Supabase's keys can't be fetched for a moment,** and a 401 would sign everyone out | Only a bad token is a 401. A failed fetch is the server's own error, so the app says the server isn't answering and tries again |
| **A route is added later with no check** | The check is on everything under `/api`, not on each route. `test_app.py` reads the routes from the app, so it covers new ones |
| **The shared app trusts the stand-in's public key,** and anyone could sign in | Only `create_app` is given the stand-in. `test_app.py` shows the shared app refusing a token from it, and having none of its routes |
| **Supabase's client needs more from the stand-in than three requests** | Tried in step 2, before anything is built on it |
| **The project signs its tokens with the older shared secret,** which the backend refuses | Checked in step 2. The owner moves the project to signing keys in Supabase's dashboard |
| **The tests reach Supabase** because the settings are in the shell | `conftest.py` and `e2e/app.ts` take them out. `start.spec.ts` fails if the browser asks anywhere but `localhost` |
| **Every old test breaks at once,** because every request now needs a token | Three files sign the old tests in: `conftest.py`, `setupTests.ts` and `signin.setup.ts`. Steps 4 and 5 end with the old tests passing before anything new is added |
| **Unit tests over a second.** One already is: "a table that can't load says why and can be tried again" takes 1.03 seconds, because it waits out two half-second retries. Migrating a database for every backend test would add more | `show` leaves no wait between tries. The backend tests copy one migrated database. Supabase's client starts only in `session.test.ts`, with its requests answered by the test. The slowest are measured again in step 4 of Phase 3 |
| **A migration fails partway on SQLite** and leaves half a database | Alembic runs inside `prepare`'s one transaction. The test of a setup that fails partway stays |
| **Migrations can't be edited once Supabase has run them** | Until this change merges, the owner deletes Accountable's tables in the dashboard and starts again (`RUN-4`). After that, a change to the tables is a new migration |
| **A second box on every page confuses the tests** that look for a table's search box | The top bar's box is a `combobox` |
| **The theme's name in local storage is in two places,** `index.html` and `mode.ts` | `menu.spec.ts` fails if they differ, because the theme is lost on a reload |
| **Render's build differs from this computer's.** It may leave out the dev libraries that build the frontend, and `npm ci` would try to install the git hooks | `--include=dev` and `--ignore-scripts`. The commands are run in a fresh clone in Phase 3 |
| **Render's own check arrives under another host name** and is refused | `render.yaml` sets no health check path, so Render only looks for the open port |
| **`render.yaml` can't be fully proved before the merge,** because Render deploys `main` | The fresh clone, then the first deploy is watched. `region` can't be changed afterwards, so it's settled here as `frankfurt` |
| **A display name set in Supabase doesn't show at once** | Accepted. It arrives with the person's next token, within the hour, or when they sign in again. `docs/STATUS.md` says so |
| **The free plans stop when unused.** Render sleeps after 15 minutes, and Supabase pauses a project after a week | Accepted (`RUN-14`). `docs/STATUS.md` says how to wake each |

### Decided against

- **A library for settings.** uv already loads `.env` for `npm start`, and Render sets the environment itself.
- **A combobox library for the search box.** The list has at most 15 results and four keys to handle.
- **A real Postgres for the tests.** The intent keeps them on SQLite, with no Docker and no internet.
- **A foreign key from `added_by` to `users`.** It needs SQLite's tables rebuilt, which is the riskiest thing a migration can do to a local database.
- **Larger ids in Postgres.** A smaller limit in `schemas.py` is one line.
- **A key file for the stand-in.** gitleaks would find it, and a new key at each start would sign everyone out at every reload.
- **Signing in for each end-to-end test.** Once is enough to test the form, and the saved storage is faster.

## Proof

| Success criterion in `intent.md` | Proof |
| --- | --- |
| 1. `npm run check` passes and never touches Supabase, with or without the settings | Run it with `.env` as it is. The owner renames `.env`, runs it again and renames it back, because Claude Code can't touch that file. `start.spec.ts` |
| 2. Signed out, every page and API route refuses. Signed in, everything works as before | `signin.spec.ts`, `test_app.py`, and every old test passing, signed in |
| 3. Every record and activity shows who added it, or "Sample data" | `people.spec.ts`, `test_people.py` |
| 4. Search finds one of each kind by part of a name, in any case | `search.spec.ts`, `test_search.py` |
| 5. The theme is remembered, and System follows the device | `menu.spec.ts`, `mode.test.ts` |
| 6. The built app runs here the way Render runs it, against Supabase | With Supabase, by hand |

Every unit test must run in under a second on this computer (`TEST-7`). `uv run pytest --durations=5` and Vitest's verbose reporter show the slowest, and `docs/STATUS.md` records them.

### Unit tests, pytest

| File | What it proves | Covers |
| --- | --- | --- |
| `test_auth.py` | A token gives the person's id, email and display name, or no name without one. With no token, a made-up one, an expired one, one signed with another key, one for another issuer or audience, or one signed with the public key as a shared secret, the answer is the same 401. `/me` gives the name and email | `API-1`, `API-7`, `ARCH-6`, `AUTH-9`, `DEC-11` |
| `test_local_auth.py` | Each teammate signs in with the made-up password and gets a session that the token check accepts, with their name, or none for Casey. A wrong password or an unknown email is a 400 with `invalid_credentials`. A session can be renewed and signed out. A token made before a restart still works. The list has the three teammates | `ARCH-8`, `AUTH-11`, `DEC-10` |
| `test_app.py` | Every route under `/api`, read from the app, answers 401 without a token. The documentation pages are off. The local copy answers `/auth`. The shared app serves the page at any address outside `/api`, with the URL and key in it. Its unknown `/api` address is a 404. It has none of the stand-in's routes, refuses the stand-in's tokens and answers to Render's host name. The two tests of hosts stay | `API-7`, `ARCH-2`, `ARCH-7`, `ARCH-10`, `AUTH-1`, `DEC-15` |
| `test_settings.py` | With all three there are settings. Without some, the message names each missing one | `RUN-8` |
| `test_db.py` | `open_postgres` gives a psycopg engine with five connections and none over, without connecting. `create_app` opens SQLite whatever `DATABASE_URL` says. The old tests stay: a new database is filled, an emptied one isn't refilled, a setup that fails partway leaves nothing, and loading waits for a save | `ARCH-9`, `DATA-8`, `DATA-9`, `DEC-9`, `RUN-4` |
| `test_migrations.py` | The migrated tables are the ones the code describes. A database from before sign-in keeps every row. Migrating twice changes nothing. In the statements for Postgres, every table created, and Alembic's own, gets row-level security | `DATA-10`, `DATA-11`, `DEC-14` |
| `test_seed.py` | The old tests of the sample data stay. The reset still replaces the local copy's data. With `DATABASE_URL` set, the command fills a new database, leaves an existing one alone and says so. A SQLite file stands in for Postgres | `RUN-3`, `RUN-4`, `RUN-5`, `RUN-6` |
| `test_people.py` | For each of the four kinds, adding sets both names and an edit sets only who changed it. Moving a card changes the deal, and marking a follow-up done changes its activity. These change nothing: a contact who becomes a customer, a link cleared by a delete, the other cards in a column and a PATCH with no fields. Sample data has no names until someone edits it. Someone with no display name shows as their email. A new display name shows on what the person added before. `added_by` in a request is ignored. Records from before sign-in were added by nobody. Rows, timelines and recent activity carry the names, and a stage change carries none | `API-8`, `API-9`, `AUTH-9`, `DATA-10`, `DATA-12`, `DATA-13`, `WHO-1`, `WHO-3` to `WHO-7` |
| `test_records.py` | An id over 2,147,483,647 is a 422, and that id itself is only missing | `API-5` |
| `test_search.py`, Phase 2 | "wind" and "WIND" both find Northwind Foods. Names only: an email or an industry finds nothing. Names that start with the text come first, then the rest, each in order ignoring case. Five results at most, with the full count. The details are the industry or the organization. Spaces around the text are ignored, and fewer than two characters is a 422. A record added a moment ago is found | `API-10`, `DEC-16`, `FIND-2`, `FIND-5`, `FIND-6`, `FIND-9` |

### Unit tests, Vitest

| File | What it proves | Covers |
| --- | --- | --- |
| `SignInPage.test.tsx` | Email, Password and Sign in, with nothing for signing up or resetting. A wrong password shows the message and keeps the email. An unreachable service says so, and the form can be sent again. After a session ended, the screen says so. The local copy lists the teammates and choosing one signs in as them. The shared app lists nobody | `AUTH-2`, `AUTH-4`, `AUTH-7`, `AUTH-11` |
| `App.test.tsx` | Signed out, any address shows the sign-in screen and asks the API for nothing. Signed in, the same address shows its page. Nothing is drawn while the session loads. Signing out empties what was loaded. From Phase 3, every page has the search box and the user menu, and the navigation has no toggle. The two tests of a page left open overnight stay | `AUTH-1`, `AUTH-3`, `AUTH-6` |
| `client.test.ts` | Every request carries the token. A 401 ends the session. A token that can't be renewed for now fails the request and leaves the session | `ARCH-6`, `AUTH-5`, `AUTH-7` |
| `session.test.ts` | With Supabase's real client and made-up answers. While the sign-in service is down, a token that ran out is an error, and the session carries on afterwards. Sign out is for this browser only, and works when the service is down. A session refused at renewal has ended. Sign out in one tab signs out the others, with no message | `AUTH-5` to `AUTH-7`, `MENU-4` |
| `OrganizationPage.test.tsx`, `ContactPage.test.tsx`, `DealPage.test.tsx` | The details end with Added by and Last changed by, with "Sample data" where there's no name | `LAY-24`, `PAGE-8`, `WHO-2`, `WHO-4` |
| `Timeline.test.tsx`, `DashboardPage.test.tsx` | An activity shows who added it after its date or time, or "Sample data". A stage change shows nobody | `ACT-6`, `DASH-7`, `WHO-3`, `WHO-7` |
| `SearchBox.test.tsx`, Phase 2 | Nothing is asked before two characters or before the pause, and spaces don't count. The groups come in order, an empty one is left out, and a long one says "and 7 more". Each result has its detail. The first is highlighted, the arrows move it and Enter opens it, which closes the list and empties the box. So does a click. Escape and a click outside close the list and keep the text. Nothing matching says so, and a failed search says why. Enter waits for the results of the text as typed, and a list that gets shorter keeps its highlight | `FIND-1`, `FIND-3` to `FIND-8` |
| `initials.test.ts`, Phase 3 | AR for "Alex Rivera", P for "Priya", the first and last of three words, capitals from lower case, and the email's first letter without a name | `AUTH-10` |
| `mode.test.ts`, Phase 3 | Each theme sets the mode and is stored. System takes the device's mode, and changes with it. Light and Dark ignore the device. With nothing stored, or nonsense, the theme is Light | `ALL-7`, `ALL-8`, `ARCH-4` |
| `UserMenu.test.tsx`, Phase 3 | The button shows the initials. The menu starts with the name and email, or only the email. The current theme is marked, and choosing another changes the mode. Sign out signs out. The arrow keys and Escape work | `AUTH-9`, `MENU-1` to `MENU-5` |

### End-to-end tests, Playwright in Chrome

| File | What it proves | Covers |
| --- | --- | --- |
| `signin.setup.ts` | Alex Rivera signs in through the form, and the browser's storage is saved for the other tests | `AUTH-11`, `TEST-6` |
| `signin.spec.ts` | Signed out, the five sections, a record page and an address with no page all show the sign-in screen, and every path in `API-1` answers 401. A wrong password shows the message and keeps the email. Signing in at `/deals/1` opens that deal. The session lasts through a reload and in a second tab. With the stored session emptied, the next load shows "You've been signed out" | `AUTH-1` to `AUTH-5`, `AUTH-7`, `API-7` |
| `people.spec.ts` | A sample record reads "Sample data" for both. Alex adds an organization, and its page names Alex for both. Morgan Ellis edits it, and Last changed by is Morgan. Casey logs an activity, which shows Casey's email in the timeline and in recent activity, where it wraps after its @ and not inside a word | `AUTH-9`, `WHO-1` to `WHO-4`, `ALL-10` |
| `start.spec.ts` | The old tests, signed in. The browser asks nowhere but `localhost`, on the sign-in screen too | `ARCH-9`, `RUN-2`, `TEST-6` |
| `restart.spec.ts` | The old test, signing in on its own ports by choosing a teammate. The session lasts through the app's restart | `AUTH-5`, `RUN-3` |
| `search.spec.ts`, Phase 2 | In the sample data, "ALL" finds Calloway Logistics first of two organizations, Renee Calloway and five of the seven deals that match, each under its heading, with "and 2 more". Enter opens the first, and the box is empty on the record's page. An organization added a moment ago is found. The box is on all five sections and a record page. Text that matches nothing says so | `ALL-9`, `FIND-1`, `FIND-2`, `FIND-4`, `FIND-7` to `FIND-9` |
| `menu.spec.ts`, Phase 3 | On a device set to dark, the app starts on Light. System turns it dark, and light again when the device changes. Dark is on every page, and remembered after a reload, a reset and signing out. With Dark stored and the app's code held back, the page is already dark, and so is the sign-in screen. Sign out shows the sign-in screen in a second tab as well. Morgan then signs in and sees ME, with Morgan's name in the menu. The menu opens and closes with the keyboard | `ALL-7`, `ALL-8`, `ARCH-4`, `AUTH-6`, `MENU-1` to `MENU-5` |

Every other spec runs as before, signed in as Alex.

### With Supabase, by hand

After `npm start`, at the end of Phase 1 and again at the end of Phase 3 (`TEST-4`):

- The first start creates and fills the tables. A second start changes nothing.
- The owner signs in with their own email and password. A wrong password is refused, and so is signing in as a made-up teammate. Sign-ups are off in Supabase's dashboard (`AUTH-8`).
- A record added straight after the first start saves, and shows the owner's display name. Editing a sample record shows it as Last changed by.
- `npm run seed`, with `DATABASE_URL` set in the terminal, says it changed nothing.
- Without one of the three settings, `npm start` stops and names it.
- Through Supabase's MCP server, read-only: the seven tables are listed, row-level security is on for each, and the security advisor reports nothing about them.
- From Phase 2 the search finds one of each kind, and from Phase 3 the menu shows the owner's initials and Sign out works.

### By eye

In Chrome at 1280 and 1440 pixels wide, in both modes, with the console open (`TEST-4`). The owner has the final say on how it looks.

- The sign-in screen: empty, with a wrong password, and after a session ended. In the local copy, with its list of teammates.
- The top bar on every section, a record page and an address with no page.
- The search list: all three groups, "and 7 more", nothing matching, and the highlight moving with the arrow keys.
- The user menu, with a display name and with only an email, and each theme marked in turn.
- A record page's last two details, and "Sample data" beside a real name in a timeline and in recent activity.
