# Spec: Pipeline

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `PIPE-1` There are six columns, in stage order. A card shows the deal's name, organization, value and close date, a Late badge if it's late, and a block that shows its value and probability.
- `PIPE-2` A card can be dropped anywhere in any column, and stays there after a refresh.
- `PIPE-3` Cards can also be moved with the keyboard. Escape puts a card back.
- `PIPE-4` Each column has an Add button, which opens the deal form at that stage.
- `PIPE-5` New deals, and deals whose stage was changed by editing, go to the top of their column.
- `PIPE-6` The top of the board shows the total value and expected revenue of all open deals. Expected revenue is value times probability.
- `PIPE-7` Each open column shows its number of deals, total value and expected revenue. Won and Lost show their number and total value.
- `PIPE-8` Won and Lost show, and add up, only the deals closed in the last 30 days, counting today, and are labelled "Last 30 days".
- `PIPE-9` Every figure changes as soon as the card is dropped, without waiting for the save. If the save fails, the card goes back.
- `PIPE-10` Clicking a card's name opens the deal. Dragging it by the name moves the card.
- `PIPE-11` An expected revenue is added up first and then rounded once to a whole dollar, with halves up, on the board and the dashboard. So the columns' figures, added together, can differ from the board's total by a dollar or two.
