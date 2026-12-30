# Spec: API

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

`API-1` Everything is under `/api`.

| Path | Methods |
| --- | --- |
| `/organizations`, `/contacts`, `/deals` | GET all, POST |
| `/organizations/{id}` | GET with its contacts and deals, PATCH, DELETE |
| `/contacts/{id}` | GET with their deals, PATCH, DELETE |
| `/deals/{id}` | GET, PATCH, DELETE |
| `/deals/{id}/move` | POST with the new stage and the id of the card to sit above, or none for the end |
| `/contacts/{id}/timeline`, `/deals/{id}/timeline` | GET |
| `/activities` | POST |
| `/activities/{id}` | PATCH, DELETE |
| `/dashboard` | GET every figure and list on the dashboard |
| `/search` | GET the organizations, contacts and deals whose names match the text given as `q` |
| `/me` | GET the signed-in person's display name and email |

- `API-2` One backend function changes a deal's stage. Adding, editing and moving a deal all use it, so the rules can't drift apart. The board applies the same rules in the browser to show a move at once, until the saved deals replace it.
- `API-3` Moving a card names the card below it instead of a row number, because older closed deals aren't on the board.
- `API-4` When an edit changes the stage and also gives a probability or closing date, the given ones win, within the limits in `EDIT-5`, `STG-3`, `STG-5` and `DATA-2`.
- `API-5` The API reports a missing record with 404. Invalid data, including a link to a record that doesn't exist, is a 422.
- `API-6` A PATCH changes only the fields it's sent.
- `API-7` Every path under `/api` needs the person's token, in the `Authorization` header (`ARCH-6`). Without one, or with one that has run out or that the project didn't sign, the answer is 401 and nothing more. FastAPI's own documentation pages are turned off.
- `API-8` Who added or changed a record is never read from a request. The API sets it from the token.
- `API-9` Each organization, contact, deal and activity comes with the names of who added it and who last changed it, or none for the sample data.
- `API-10` `/search` ignores spaces around the text, and answers 422 to fewer than two characters. It reads the names of all three kinds and matches them itself, ignoring case, so SQLite and Postgres can't give different answers. That suits a few hundred records of each kind, as the tables do (`TAB-8`). For each kind it returns the first five matches, in the order of `FIND-5`, with the number of matches.
