# Spec: Records

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

## Tables: Organizations, Contacts and Deals

| ID | Table | Columns | First sorted by |
| --- | --- | --- | --- |
| TAB-1 | Organizations | Name, industry, website, contacts, open deals | Name |
| TAB-2 | Contacts | Name, organization, job title, email, phone, status | Name |
| TAB-3 | Deals | Name, organization, main contact, stage, value, probability, close date | Close date, latest first |

- `TAB-4` The search box filters as you type, ignoring case, across every column shown. It looks for text as the screen shows it, such as "$48,000".
- `TAB-5` Clicking a heading sorts by it, and clicking again reverses the order. Stages sort in pipeline order, and statuses from lead to customer. Blanks go last either way.
- `TAB-6` Contacts can be filtered by all, lead, qualified or customer. The filter and the search work together.
- `TAB-7` An Add button opens a form. Each row has Edit and Delete, and clicking the name opens the record's page.
- `TAB-8` All the rows are on one page. The tables stay quick at 500 records, so there is no paging.
- `TAB-9` When nothing matches the search or the filter, the table says so and offers to clear them.

## Record pages

- `PAGE-1` **Organization:** its details, contacts and deals.
- `PAGE-2` **Contact:** its details, organization, the deals where they are the main contact, and a timeline.
- `PAGE-3` **Deal:** its details, organization, main contact and a timeline.
- `PAGE-4` Every page has Edit and Delete. Contact and deal pages also have Log activity.
- `PAGE-5` Every linked record shown can be clicked to open it.
- `PAGE-6` A page's lists of contacts and deals each have an Add button, which opens the form with this record already chosen.
- `PAGE-7` A detail with nothing in it reads "Not set".
- `PAGE-8` Every page's details end with who added the record and who last changed it. `accounts.md` has the rules (`WHO-1` to `WHO-7`).

## Adding and editing

| ID | Record | Required | Optional |
| --- | --- | --- | --- |
| EDIT-1 | Organization | Name | Website, industry, notes |
| EDIT-2 | Contact | Name, status (starts as Lead) | Email, phone, job title, organization |
| EDIT-3 | Deal | Name, stage (starts as New), value | Organization, main contact, probability (starts as the stage's), expected close date |
| EDIT-4 | Activity | Type, description, when it happened (starts as now) | Follow-up date, done |

- `EDIT-5` A deal's value is in whole US dollars, from zero to $1,000,000,000, and its probability is a whole number from 0 to 100.
- `EDIT-6` Choosing a deal's main contact fills in their organization if the deal has none. The two can differ: an organization that was filled in follows a change of contact, and one chosen by hand stays.
- `EDIT-7` Duplicate names and emails are allowed. Where a contact is chosen from a list, their organization is shown beside their name to tell them apart.
- `EDIT-8` Spaces around text are removed, and required text can't be only spaces.
- `EDIT-9` An edit saves only the fields that were changed, so a form opened a while ago can't undo a change made in another window or by another person.
- `EDIT-10` Clicking outside an open form does nothing, so typing isn't lost. Escape and Cancel close it.
- `EDIT-11` The deal form shows the chosen stage's probability at once, with an expected close date for an open stage or a closing date for Won or Lost. Going back to the deal's own stage before saving brings back its own probability and closing date.
- `EDIT-12` A website opens in a new tab, and can be typed without `https://`. Only web addresses become links.

## Deleting

`DEL-1` A dialog names the record and says exactly what will happen, with counts, for example: "Delete Northwind Foods? Its 3 contacts and 2 deals will stay, with no organization set."

| ID | Deleting | Keeps | Also deletes |
| --- | --- | --- | --- |
| DEL-2 | Organization | Its contacts and deals, with no organization | Nothing |
| DEL-3 | Contact | Its deals, with no main contact | Activities logged on the contact |
| DEL-4 | Deal | Its organization and contact | Activities logged on the deal and its stage changes |
| DEL-5 | Activity | The contact or deal | Nothing |

`DEL-6` Deleting a record from its own page goes back to its table.
