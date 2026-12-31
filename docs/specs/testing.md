# Spec: Testing

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `TEST-1` **Backend, pytest:** the records and links, stage-change rules, delete rules, card order, timelines, dashboard figures and sample data. Also the token check, with no token, an expired one and one signed by someone else, the local copy's sign-in, who added and changed each kind of record, the search, the migrations and the reset that deletes nothing on Postgres.
- `TEST-2` **Frontend, Vitest:** the tables' search, sort and filter, the board's totals, the funnel's shape, late and overdue labels, timelines, dialogs, forms and pages. Also the session when it's renewed, refused or signed out, the sign-in screen, the user menu and its three themes, initials, the search box and its keyboard, and who added a record.
- `TEST-3` **End to end, Playwright in Chrome:** starting, restarting and resetting, every section, the record pages and timelines, dark mode and that it's remembered after a reload, an empty app and a salesperson's day from start to finish, with no errors in the browser's console. Also signing in and out, every page and API path refusing a signed-out visit, the System theme on a device set to dark, a search that finds one of each kind, and a record that shows who added it and then who changed it.
- `TEST-4` **By eye:** passing tests is necessary, but it isn't enough. Each new or changed screen is used in both modes in a real browser the way a salesperson would, with no errors in the console, and the project's owner has the final say on how it looks. The shared app is also tried by hand with `npm start`, signed in against Supabase, before a change to it merges.

`TEST-5` Unit tests that depend on the date set it themselves, so they give the same result on any day. The end-to-end tests use the real date, and count their dates from today.

`TEST-6` No test touches Supabase, or needs the internet, a secret or anyone's real password. The tests and ui-check run the local copy and sign in as its made-up teammates (`AUTH-11`), and they pass with or without the settings in `.env`.

`TEST-7` Every unit test runs in under a second on this computer, because CI's computer is much slower.
