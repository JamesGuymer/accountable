# Spec: Data

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

`DATA-1` There are five tables:

| Table | Columns |
| --- | --- |
| `organizations` | id, name, website, industry, notes, created_at |
| `contacts` | id, name, email, phone, job_title, status, organization_id, created_at |
| `deals` | id, name, organization_id, contact_id, stage, value, probability, expected_close_on, closed_on, position, created_at |
| `activities` | id, type, contact_id or deal_id, description, happened_at, follow_up_on, done |
| `stage_changes` | id, deal_id, from_stage, to_stage, changed_at |

- `DATA-2` **Two dates for a deal.** `expected_close_on` is never overwritten. `closed_on` is set only while the deal is Won or Lost. The app shows one "Close date", which is `closed_on` for a closed deal and `expected_close_on` for an open one. Reopening a deal clears `closed_on`, so nothing has to be remembered and put back.
- `DATA-3` **The furthest stage is worked out** from `stage_changes` and the current stage, and isn't stored. A deal added straight into Lost counts only in New.
- `DATA-4` **`position`** is the card's place in its column, counted from the top.
- `DATA-5` **The database applies the delete rules** through its foreign keys: links to a deleted organization or contact are cleared, and activities and stage changes are deleted with their contact or deal.
- `DATA-6` An activity belongs to exactly one contact or deal, which the database checks.
- `DATA-7` `value` is in whole dollars. Moments are stored in UTC and shown in local time. Close and follow-up dates are plain dates.
- `DATA-8` **Saves take turns.** Each one is a single transaction that waits for the one before it, and is finished before the API answers.
