# Status

The MVP in `docs/spec.md` is built, following `docs/plan.md`. Its owner still has to approve the finished screens (criterion 7).

- [x] Phase 1: an empty app that starts and tests itself
- [x] Phase 2: try the drag and drop
- [x] Phase 3: the data and its rules
- [x] Phase 4: the API
- [x] Phase 5: the tables and forms
- [x] Phase 6: record pages and timelines
- [x] Phase 7: the pipeline on real data
- [x] Phase 8: the dashboard
- [ ] Phase 9: finish. Everything is done except the owner's approval of the screens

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

Open http://localhost:5173. The first start fills a new database with sample data. Ctrl+C stops the app. It works offline.

## Reset

```sh
npm run seed
```

This replaces all the data with the sample data. It works while the app is running: refresh the page afterwards.

## Test

```sh
npm test
```

This runs the backend, frontend and browser tests, which need Google Chrome. They use their own databases and ports, so the app can stay open. To run one part, use `npm run test:backend`, `npm run test:frontend` or `npm run test:e2e`.

The browser tests take about a minute and a half. They can be split between terminals by giving each its own copy of the app:

```sh
E2E_COPY=1 npx playwright test -c e2e --shard=1/2
E2E_COPY=2 npx playwright test -c e2e --shard=2/2
```

## In a Dropbox folder on a Mac

Dropbox should ignore the installed libraries and the database. If one of these folders is deleted, create it again and run this in the repo's root:

```sh
xattr -w 'com.apple.fileprovider.ignore#P' 1 node_modules frontend/node_modules .venv backend/data
```
