# Spec: Search

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `FIND-1` A search box in the top bar (`ALL-9`) finds organizations, contacts and deals from any page. Its placeholder reads "Search organizations, contacts and deals".
- `FIND-2` It looks for the text anywhere in a name, ignoring case, so "wind" finds Northwind Foods. It searches names only: an organization's, a contact's and a deal's.
- `FIND-3` It searches as you type, after a short pause, once there are two characters. Spaces around the text are ignored.
- `FIND-4` The results open in a list under the box, grouped as Organizations, Contacts and Deals, in that order. A group with no matches is left out.
- `FIND-5` A group shows at most five results. Names that start with the text come first, then the rest, each in alphabetical order, ignoring case. A group with more matches says how many more there are, such as "and 7 more".
- `FIND-6` Each result shows the name with a detail to tell it apart: an organization's industry, and a contact's or a deal's organization.
- `FIND-7` Clicking a result opens the record's page, closes the list and empties the box. The first result starts highlighted. The arrow keys move the highlight, Enter opens the highlighted result, and Escape or a click outside closes the list and keeps the text.
- `FIND-8` When nothing matches, the list says so, such as "Nothing matches 'xyz'". If the search can't load, the list says why (`ALL-6`).
- `FIND-9` The results are what's saved at that moment, so they include other people's changes. The search is separate from a table's own search box (`TAB-4`), which filters the rows on that page by every column.
