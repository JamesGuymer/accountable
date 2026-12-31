# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It's a short summary of the whole product as it stands today, with an index of the area files in `docs/specs/`, which hold the detail. Then read only the area files the current change touches. Together they're the spec, the authority on what Accountable does.

- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how we write code. Read it before you write or change any
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: a folder for each change, with its `intent.md` and `plan.md`. Read only the current branch's folder. The others are a record of finished changes

Keep the spec up to date in the same change: update `docs/spec.md` and every area file that the change affects, and add a new area file to the index

Update `docs/STATUS.md` when you finish a piece of work

When you plan or build anything that relies on a service, the database or another tab, decide what the app does if that fails, is slow or changes in the meantime, and test it. Reviews of two changes have found this missed

When the work departs from `plan.md`, even in a late fix, update `plan.md` to match

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`

## Checks

`npm run check` runs every check, and fails if any of them fails: formatting, linting, types, a search for secrets, whether `plan.md` names every file changed in the app and its tests, and `npm test`. It takes about three minutes, and needs Google Chrome and gitleaks.

- `npm run check:quick` leaves out the end-to-end tests and takes about 10 seconds. Use it as you work
- `npm run format` fixes the formatting
- `npm test` runs only the tests: backend, frontend and end-to-end, with type checks. It stops at the first part that fails. Unit test coverage must be at least 80%, and the unit tests must run at least 30% of the lines in each frontend file

Hooks run some of this for you:

- Before each commit, lefthook formats the staged files, then checks linting, types and secrets
- When Claude Code finishes a turn, it runs `npm run check:quick`. A failure is sent back once for you to fix
- Claude Code can't edit `.env`. Tell the user what to change instead

GitHub Actions runs `npm run check:quick` on Linux after every push, from `.github/workflows/ci.yml`. It leaves out the end-to-end tests, so they run only on your computer, in `npm run check`.

Run `npm run check` before you call a piece of work finished, and fix any failure at its root cause. Never skip or weaken a test or a rule to make it pass. If a rule doesn't suit the project, ask first.
