# Spec: Decisions

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

Choices that shape the design. The other area files have the detail.

- `DEC-1` **Stage colors:** the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean). Won is Midnight in light mode and Sea Mist in dark mode, where Midnight would almost disappear. Lost is a muted grey-blue. Raspberry is only for late, overdue and Delete.
- `DEC-2` **Readable text:** in both modes, small text has a contrast of at least 4.5 to 1 with what's behind it, and large or bold text at least 3 to 1. White on Cerulean or Raspberry is only for large or bold text, because the contrast is too low when small. Small badges use a pale tint with a darkened version of the color or, in dark mode, a deep tint with a lightened version.
- `DEC-3` **Reopened deals in the funnel:** a deal counts in Won only while it is won. Once reopened, it counts up to its furthest open stage.
- `DEC-4` **Drag and drop:** `@dnd-kit/react`, pinned to an exact version because it hasn't reached version 1.
- `DEC-5` **Deal values:** whole US dollars, with no cents.
- `DEC-6` **Dashboard period:** the monthly charts cover the last 12 months including this one. The funnel covers every deal.
- `DEC-7` **Layout:** on December 26, 2026 the project's owner chose the dashboard of mockup 2 and the pipeline board of mockup 3, which they preferred to mockup 2's, with a new top-down funnel in place of mockup 2's steps.
- `DEC-8` **Remembering the theme:** the browser keeps the choice, because it's a display preference, and the database is for the business's records. The page can then be drawn in the right mode without waiting for sign-in or the API.
- `DEC-9` **Two ways to run:** the shared app uses Supabase. The local copy uses a SQLite file and made-up teammates, so the tests, ui-check and everyday development need no internet, no secret and nobody's real password. The command decides which, never the settings: a missing setting stops the shared app, where it could otherwise have started as a local copy that anyone can sign in to.
- `DEC-10` **One way to sign in:** the local copy answers the same sign-in requests that Supabase does, so the frontend has a single sign-in path and the tests run it for real.
- `DEC-11` **Checking tokens here:** the backend checks each token itself, with the public keys that Supabase publishes. No request waits for Supabase, and the backend holds no Supabase secret. The cost is that someone removed keeps their access until their token runs out, within the hour.
- `DEC-12` **Our own list of people:** who added a record is looked up in a `users` table of our own, kept up to date from each person's token, and not in Supabase's own tables. It works the same on SQLite, and needs no secret key.
- `DEC-13` **Row-level security with no policies:** Supabase serves the tables in its `public` schema to anyone holding the publishable key, unless row-level security is on. With it on and no policies, only the backend can read them, as the database's owner.
- `DEC-14` **Migrations:** the shared data can't be thrown away to change a table, so each change to the tables is a migration in git, run by Alembic.
- `DEC-15` **One web service:** FastAPI serves the built frontend as well as the API, so there's one thing to deploy and one address, with no cross-origin setup. It writes the Supabase URL and publishable key into the page as it serves it, so the built files hold no key and one build works anywhere.
- `DEC-16` **Search in the API:** the API searches the saved data, so it finds what other people have just added, and it searches names only.
