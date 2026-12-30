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

- `API-2` One backend function changes a deal's stage. Adding, editing and moving a deal all use it, so the rules can't drift apart. The board applies the same rules in the browser to show a move at once, until the saved deals replace it.
- `API-3` Moving a card names the card below it instead of a row number, because older closed deals aren't on the board.
- `API-4` When an edit changes the stage and also gives a probability or closing date, the given ones win, within the limits in `EDIT-5`, `STG-3`, `STG-5` and `DATA-2`.
- `API-5` The API reports a missing record with 404. Invalid data, including a link to a record that doesn't exist, is a 422.
- `API-6` A PATCH changes only the fields it's sent.
