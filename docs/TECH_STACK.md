This project will use the following high level technical stack:

1. Node.js 26, the current LTS (24.15 or later works) / TypeScript for the frontend, using React and Vite, in `frontend/`
2. Python 3.12 for the backend using uv, with FastAPI, in `backend/`, with `pyproject.toml` and `uv.lock` at the repo root

The frontend gets its data from the backend's JSON API. The backend keeps the data in a local SQLite database file, using SQLAlchemy Core with no raw SQL, and fills it with the sample data when the database is new.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

For now it runs locally. Later, Supabase will provide sign-in and the database, and the app will be deployed to Render.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` as an npm workspace, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend and the frontend together
- `npm test` runs all the tests and fails if any test fails, or if unit test coverage is under 80%
- `npm run check` runs all the checks below and `npm test`, and fails if any of them fails
- `npm run check:quick` does the same without the end-to-end tests
- `npm run format` fixes the formatting
- `npm run seed` resets the database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit tests for the backend, using pytest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.

The checks are:

1. Prettier and ESLint for the frontend, with the recommended TypeScript, React Hooks and accessibility rules
2. ruff for the backend's formatting and linting
3. A cyclomatic complexity of at most 15 for each function, in both
4. tsc for the types in the frontend and the end-to-end tests, and ty for the backend's
5. gitleaks for secrets, in every commit and in the files on disk. Only a git-ignored `.env` may hold them
6. `scripts/check-plan.mjs`, for files changed in `backend/`, `frontend/` or `e2e/` that the branch's `plan.md` doesn't name in backticks. It passes on a branch with no plan

Hooks run some of them automatically:

- Before each commit, lefthook formats the staged files, then runs the linting, types and gitleaks, set in `lefthook.yml`. `npm install` sets up the git hook, through the `prepare` script, because npm 12 blocks lefthook's own install script
- When Claude Code finishes a turn, it runs `npm run check:quick` and is sent any failure to fix, once
- Claude Code is stopped from editing `.env`. This covers its file tools and shell commands that name the file, but not a script that opens it
- The `reviewer` subagent can run only shell commands that read, such as `git diff` and `grep`

The three for Claude Code are in `.claude/hooks/`. The reviewer's is turned on in `.claude/agents/reviewer.md`, and the other two in `.claude/settings.json`.

GitHub Actions runs `npm run check:quick` on Linux after every push to any branch, set in `.github/workflows/ci.yml`. The end-to-end tests are left out because they take up most of the time, so they run only on your computer, in `npm run check`. The plan check is skipped there too, because it compares the branch with `main`, and GitHub's `main` can be behind. gitleaks runs first, so a leaked secret fails the run straight away. The workflow uses no secrets.

typescript-eslint doesn't support TypeScript 7 yet. So, as Microsoft recommends, the `typescript` package is TypeScript 6 for ESLint to use, and `@typescript/native` is TypeScript 7, which provides `tsc`.
