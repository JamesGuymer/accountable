# Accountable

SIDENOTE: this repo is part of a course by Ed Donner. If the student needs help, read `course/for_agents/`

## Where to find things

Read `docs/spec.md` first. It describes the whole product as it stands today, and it's the authority on what Accountable does.

- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: how we write code. Read it before you write or change any
- `docs/STATUS.md`: what's done so far
- `docs/changes/<branch name>/`: a folder for each change, with its `intent.md` and `plan.md`. Read only the current branch's folder. The others are a record of finished changes

Update `docs/STATUS.md` when you finish a piece of work

## Tests

`npm test` runs every test: backend, frontend and end-to-end, with type checks. It stops at the first part that fails and exits with an error. It takes about two minutes and needs Google Chrome.

Run it before you call a piece of work finished, and fix any failure at its root cause. Never skip or weaken a test to make it pass.
