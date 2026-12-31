# Status

The MVP is built, following `docs/changes/mvp/plan.md`. Its owner has approved the finished screens (criterion 7 in `docs/changes/mvp/intent.md`).

- [x] Phase 1: an empty app that starts and tests itself
- [x] Phase 2: try the drag and drop
- [x] Phase 3: the data and its rules
- [x] Phase 4: the API
- [x] Phase 5: the tables and forms
- [x] Phase 6: record pages and timelines
- [x] Phase 7: the pipeline on real data
- [x] Phase 8: the dashboard
- [x] Phase 9: finish. Everything is done except the owner's approval of the screens

Dark mode is built on the `dark-mode` branch, following `docs/changes/dark-mode/plan.md`. Screenshots of the dashboard and the pipeline in both modes are beside the plan.

- [x] Phase 1: the colors
- [x] Phase 2: the toggle
- [x] Phase 3: finish. The owner approved the look on December 29, 2026

Sign-in, search and the user menu are built on the `multi-user` branch, following `docs/changes/multi-user/plan.md`, and tested on the local copy.

- [x] Phase 1: sign-in and the database
- [x] Phase 2: search
- [x] Phase 3: the user menu
- [ ] The owner runs `npm start` and goes through "With Supabase, by hand" in the plan. A look at the live database on December 31, 2026 found the seven tables made and filled, row-level security on for each, and one person who had saved something. The rest of the list isn't recorded as done, and `render.yaml` is first proved by the first deploy
- [ ] The owner runs `npm run check` with `.env` renamed, then renames it back (criterion 1 in `docs/changes/multi-user/intent.md`)
- [ ] The owner approves the new screens: the sign-in screen, the top bar, the search list, the user menu and who added each record

The slowest unit tests on this computer, which must each stay under a second (`TEST-7`): 0.38 seconds in the backend ("loading the sample data waits for a save to finish") and 0.38 in the frontend ("choosing a stage sets the probability, and Won and Lost lock it").

`npm run check` runs every check on the code: formatting, linting, types, secrets, the plan's list of files and all the tests, with unit test coverage of at least 80%, and no frontend file that the unit tests barely run. Hooks run most of them before each commit and when Claude Code finishes a turn. Another stops Claude Code from editing `.env`.

The docs are ready for further changes: `docs/spec.md` summarizes the whole product as it stands and indexes the area files in `docs/specs/`, which have the detail, and each change has its own folder in `docs/changes/`. The coding standards are in `docs/STANDARDS.md`, and reviews check changes against them. `docs/IMPROVE.md` says how to improve the harness before each merge.

Claude Code has two subagents, in `.claude/agents/`. `reviewer` reviews a branch with `docs/REVIEW.md`, and `ui-check` checks the running app in the browser against the brand and the spec. Both only report what they find, and a hook stops `reviewer` from running any shell command that isn't for reading.

## Known library bug

On a slow computer, a dragged card could stay in the column before the one where the pointer stopped, because dnd-kit ignores a move made while the board is being redrawn ([issue 2198](https://github.com/clauderic/dnd-kit/issues/2198)). It made a CI run fail. `frontend/src/pages/pipeline/CatchUp.ts` works around it, and can go once the library is fixed.

- [ ] A card let go during the redraw itself, before it has caught up with the pointer, can still land in an earlier column

## Review findings

### First review

From the review of `mvp` against `main` with `docs/REVIEW.md`, on December 27, 2026. All are fixed. The Windows fix hasn't been tried on Windows.

Important:

- [x] An edit could be saved over the wrong record, when the browser jumped back from one record's page to another of the same kind with the form open
- [x] A deal's probability set by hand was lost when another stage was chosen in the form and then the first one again (`STG-3`)
- [x] `community_contributions/` had been deleted, which also broke a link in `README.md`
- [x] `npm test` couldn't pass on Windows, because of `time.tzset()` in `test_db.py` and how `e2e/app.ts` starts npm

Nits:

- [x] `.claude/settings.json` allowed `npn test` instead of `npm test`
- [x] Two saves at the same moment could fail with "database is locked"
- [x] The dialog for deleting a deal didn't count its stage changes, and mentioned them when there were none (`DEL-1`)
- [x] The API answered requests addressed to any host name

### Second review

From another review of `mvp` against `main` with `docs/REVIEW.md`, on December 27, 2026. All are fixed.

Important:

- [x] Saving an edit from an out-of-date form undid changes made elsewhere, such as reopening a deal that had been won in another window, because the forms sent every field

Nits:

- [x] After midnight, the dashboard showed the new date but kept the old day's figures, so on the 1st "this month" was still last month (`DASH-1`)
- [x] In the deal form, changing a contact picked by mistake kept the first one's organization (`EDIT-6`)
- [x] The API answered 500 for an id too large for the database, or an activity's time with no date in UTC, and the app said the server wasn't answering (`API-5`)
- [x] `docs/changes/mvp/plan.md` named `board.ts`, which is `boardState.ts`, and gave a fixed width of 110 pixels for the funnel's labels, which depends on the label

### Third review

From a third review of `mvp` against `main` with `docs/REVIEW.md`, on December 27, 2026. All are fixed.

Important: none.

Nits:

- [x] `npm run seed` could fail with "database is locked" when the app was saving at the same moment, because the reset didn't wait its turn. Filling a new database had the same fault (`RUN-3`)
- [x] A deal deleted in another window while its card was being dragged caused an error when it was dropped, and the board stopped following the saved deals (`PIPE-2`)
- [x] The file lists in `docs/changes/mvp/plan.md` left out some of the files

### Dark mode

From the review of `dark-mode` against `main` with `docs/REVIEW.md`, on December 29, 2026. It's fixed.

Important: none.

Nits:

- [x] `docs/changes/dark-mode/plan.md` didn't mention the new port, or list `vite.config.ts`. The MVP's plan had gone out of date in the same way, so `npm run check` now looks for changed files that the plan doesn't name

### Subagents

From trying `reviewer` on the commit "Deploy: harness improved", on December 29, 2026.

Important:

- [x] The check on the plan's list of files passed a file that the plan didn't name, if its name was an ordinary word in the text: "dark mode" counted as `mode.ts`. It now looks only for file names in backticks

### Sign-in, search and the user menu

From the review of `multi-user` against `main` with `docs/REVIEW.md`, on December 31, 2026.

Important:

- [x] When Supabase couldn't be reached to renew a token, the session was deleted and the person had to sign in again (`AUTH-5`)
- [x] Sign out also signed the person out of their other browsers and devices (`AUTH-6`)
- [x] Sign out did nothing, and said nothing, when Supabase couldn't be reached (`AUTH-6`, `MENU-4`)
- [x] A session that Supabase refused to renew went to the sign-in screen with no message (`AUTH-7`)

Nits:

- [ ] The token check allows no difference between the clocks of Supabase and the API's computer, so a fresh sign-in could be refused
- [ ] Too many tries at signing in reads as a wrong password (`AUTH-4`)
- [ ] After Sign out, the next person to sign in opens the page the last one was on, not the dashboard (`AUTH-3`)
- [ ] Signed out, an unknown path under `/api` answers 404 and a wrong method 405, not 401 (`API-7`)

From `ui-check` and Supabase's security advisor, for the owner to decide:

- [ ] On the dashboard, the month under each large day number isn't in the font for dates (`LOOK-3`). It was so before this change
- [ ] Supabase's check for leaked passwords is off

All four Important findings were in `session.ts`, which no unit test ran, because every test replaces it with a stand-in. The total coverage hid that, so `npm run check` now also looks at each frontend file. Linting had failed twice on generated folders, `dist` and then `coverage`, so ESLint and Prettier now skip whatever git ignores.

## Set up once, online

Install [Node.js](https://nodejs.org) 24.15 or later (or 26 or later) and [uv](https://docs.astral.sh/uv/), then run this in the repo's root:

```sh
npm install
uv sync
```

## Start

```sh
npm run dev
```

Open http://localhost:5200 and sign in. This is the local copy: it has its own database and three made-up teammates, and it never reads `.env` or touches Supabase. Choose a teammate from the list under the form, or type one's email with the password `accountable`:

- Alex Rivera, `alex@accountable.example`
- Morgan Ellis, `morgan@accountable.example`
- `casey@accountable.example`, who has no display name

The first start fills a new database with sample data. Ctrl+C stops the app. It works offline.

## Reset

```sh
npm run seed
```

This replaces all the local copy's data with the sample data. It works while the app is running: refresh the page afterwards. It never deletes anything in Supabase (see "Reset the shared data").

## The shared app

The shared app keeps its data and its people in Supabase. It runs on Render, and on this computer with `npm start`.

### Settings

Three, in a `.env` file in the repo's root, which git ignores. All three come from the Supabase project's dashboard:

```sh
DATABASE_URL=       # Connect > Session pooler: the connection string, with the database password in it
SUPABASE_URL=       # The project's URL, such as https://abcdefgh.supabase.co
SUPABASE_PUBLISHABLE_KEY=   # Settings > API keys: the publishable key
```

Only the shared app reads them. Without one, it stops and names it.

### Start it on this computer

```sh
npm start
```

This builds the frontend and starts Accountable the way Render does, at http://localhost:5300. It needs the internet. Each start brings the tables in Supabase up to date, and the first fills them with the sample data.

### Add a person

In Supabase's dashboard, under **Authentication**:

1. Once: under **Sign In / Providers**, turn off "Allow new users to sign up", so nobody can make an account for themselves.
2. Under **Users**, choose **Add user**, then **Create new user**. Give their email and a password, and leave "Auto Confirm User" ticked.
3. Give them a display name in the **SQL Editor**, because the form has no box for one:

```sql
update auth.users
set raw_user_meta_data = coalesce(raw_user_meta_data, '{}'::jsonb) || '{"display_name": "Priya Shah"}'
where email = 'priya@example.com';
```

Without a display name, Accountable shows their email. A new name shows with the person's next token, within the hour, or when they sign in again, and on what they added before once they next save something. Deleting a user under **Users** signs them out within the hour.

### Reset the shared data

`npm run seed` never deletes anything in Supabase. To start again, delete Accountable's seven tables in the dashboard's **Table Editor** (`organizations`, `contacts`, `deals`, `activities`, `stage_changes`, `users` and `alembic_version`), then run `npm start`, which creates and fills them.

### Render

`render.yaml` describes one free web service. In Render's dashboard, choose **New**, then **Blueprint**, and pick this repo. Render asks for the three settings once. After that, each push to `main` is deployed when its CI run has passed.

On the free plans, Render puts the app to sleep after 15 minutes without a visit, and the next visit waits about a minute. Supabase pauses a project that hasn't been used for a week: restore it from the project's page in Supabase's dashboard.

## Check

Install [gitleaks](https://github.com/gitleaks/gitleaks#installing) once, because every commit needs it too. Then:

```sh
npm run check
```

This runs every check, including the tests, and ends with a table of what passed. `npm run check:quick` leaves out the browser tests, and `npm run format` fixes the formatting.

Each commit formats the staged files and runs the checks that need no tests, which takes about two seconds. `npm install` sets this up, so run it again in a copy of the repo from before the hooks.

GitHub runs `npm run check:quick` after every push, once workflows are enabled in the repo's **Actions** tab. It leaves out the browser tests, so run `npm run check` on your computer before you push.

## Test

```sh
npm test
```

This runs the backend, frontend and browser tests, which need Google Chrome. They use their own databases and ports, so the app can stay open. To run one part, use `npm run test:backend`, `npm run test:frontend` or `npm run test:e2e`.

The browser tests take about two and a half minutes. They can be split between terminals by giving each its own copy of the app:

```sh
E2E_COPY=1 npx playwright test -c e2e --shard=1/2
E2E_COPY=2 npx playwright test -c e2e --shard=2/2
```

## In a Dropbox folder on a Mac

Dropbox should ignore the installed libraries and the database. If one of these folders is deleted, create it again and run this in the repo's root:

```sh
xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules frontend/node_modules .venv backend/data
```
