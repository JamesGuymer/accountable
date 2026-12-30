# Spec: Testing

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `TEST-1` **Backend, pytest:** the records and links, stage-change rules, delete rules, card order, timelines, dashboard figures and sample data.
- `TEST-2` **Frontend, Vitest:** the tables' search, sort and filter, the board's totals, the funnel's shape, late and overdue labels, timelines, dialogs, forms and pages.
- `TEST-3` **End to end, Playwright in Chrome:** starting, restarting and resetting, every section, the record pages and timelines, dark mode and that it's remembered after a reload, an empty app and a salesperson's day from start to finish, with no errors in the browser's console.
- `TEST-4` **By eye:** passing tests is necessary, but it isn't enough. Each new or changed screen is used in both modes in a real browser the way a salesperson would, with no errors in the console, and the project's owner has the final say on how it looks.

`TEST-5` Unit tests that depend on the date set it themselves, so they give the same result on any day. The end-to-end tests use the real date, and count their dates from today.
