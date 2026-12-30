# Spec: Data

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

`DATA-1` There are six tables:

| Table | Columns |
| --- | --- |
| `users` | id, email, name |
| `organizations` | id, name, website, industry, notes, created_at, added_by, changed_by |
| `contacts` | id, name, email, phone, job_title, status, organization_id, created_at, added_by, changed_by |
| `deals` | id, name, organization_id, contact_id, stage, value, probability, expected_close_on, closed_on, position, created_at, added_by, changed_by |
| `activities` | id, type, contact_id or deal_id, description, happened_at, follow_up_on, done, added_by, changed_by |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- `DATA-2` **Two dates for a deal.** `expected_close_on` is never overwritten. `closed_on` is set only while the deal is Won or Lost. The app shows one "Close date", which is `closed_on` for a closed deal and `expected_close_on` for an open one. Reopening a deal clears `closed_on`, so nothing has to be remembered and put back.
- `DATA-3` **The furthest stage is worked out** from `stage_changes` and the current stage, and isn't stored. A deal added straight into Lost counts only in New.
- `DATA-4` **`position`** is the card's place in its column, counted from the top.
- `DATA-5` **The database applies the delete rules** through its foreign keys: links to a deleted organization or contact are cleared, and activities and stage changes are deleted with their contact or deal.
- `DATA-6` An activity belongs to exactly one contact or deal, which the database checks.
- `DATA-7` `value` is in whole dollars. Moments are stored in UTC and shown in local time. Close and follow-up dates are plain dates.
- `DATA-8` **Saves take turns.** Each one is a single transaction that waits for the one before it, and is finished before the API answers. In Postgres each save first takes a lock that all saves share, so this holds when several people save at once.
- `DATA-9` **Two databases.** The shared app keeps its data in Postgres on Supabase, reached through the session pooler, because Render can't reach the direct address. The local copy and the tests use SQLite files. The same SQLAlchemy Core queries run on both. The shared app keeps at most five connections open, well inside the pooler's limit.
- `DATA-10` **Migrations.** The tables are changed only by migrations in git, which Alembic runs in order when the app starts, on both databases. The first accepts a database that already has the five tables from before sign-in, so a local database from then keeps its data. Its records count as sample data, with nobody as who added them.
- `DATA-11` **Row-level security** is on for every table in Postgres, with no policies (`DEC-13`). The migration that creates a table turns it on. That goes for Alembic's own table, and for every table a later change adds. It's the one statement written as SQL, because SQLAlchemy has no call for it.
- `DATA-12` **`users`** has a row for each person who has saved something: their id from Supabase, their email and their display name. Each save first brings the saver's row up to date from their token, so a changed name reaches Accountable with that person's next save.
- `DATA-13` **`added_by` and `changed_by`** hold a user's id, and are empty for the sample data. Adding a record sets both, and each change after that sets `changed_by` (`WHO-5`).
