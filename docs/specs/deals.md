# Spec: Changing a deal's stage

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

`STG-1` The same rules apply whether the card is dragged or the deal is edited.

`STG-2` Each stage has a usual probability of close:

| Stage | Usual probability |
| --- | --- |
| New | 10% |
| Qualified | 25% |
| Proposal | 50% |
| Negotiation | 75% |
| Won | 100% |
| Lost | 0% |

- `STG-3` The deal takes the new stage's probability. One set by hand lasts until the next change of stage. For Won and Lost it can't be changed.
- `STG-4` An entry such as "Moved from Proposal to Negotiation" is added to the timeline.
- `STG-5` **Moving to Won or Lost** sets the closing date to today. It can be edited, but not to a future date.
- `STG-6` **Moving to Won** also makes the main contact a customer.
- `STG-7` **Moving back to an open stage** removes the closing date, so the expected close date applies again. The contact's status doesn't change.
- `STG-8` A deal added straight into Won or Lost follows the same rules, but has no "Moved" entry.
- `STG-9` A deal is **late** when it's open and its expected close date is before today. A deal due today isn't late.
