# Spec: Accountable

The spec describes the whole product as it stands today: what it does, how it looks and how it's built. It's the authority on all three, and each change to the product updates it. This file is the summary and the index, and the area files in `docs/specs/` have the detail. `docs/TECH_STACK.md` has the stack.

In the area files and in Not in the product, every statement has an ID, such as `TAB-4`, for plans and reviews to refer to. IDs don't change: a new statement takes the next number in its group, and a removed one's number isn't used again. A group stays in one file, which the index names.

## Problem

A small business keeps track of its customers and sales in spreadsheets, inboxes and people's heads. Nobody can see at a glance which companies it deals with, who its contacts are, what's in the sales pipeline, what happened last with a customer or what needs doing next.

## Product

Accountable is a business management system: a sales CRM that will grow into a full Business OS, including ERP. Today it's a complete sales CRM that a small team shares on the web. Think of it as a private Salesforce that does the everyday CRM essentials really well. It should feel sharp, modern and professional, and be a pleasure to use, with a dashboard that's visually stunning.

It's for a small sales team, who use it every day. Everyone signs in and works on the same organizations, contacts and deals, and everyone can do everything. In practice it's for demonstration and learning, with the sample data, and it doesn't hold real customer data. Supabase holds its data and its sign-in, and Render runs it. It isn't connected to any other system.

It has five sections:

- **Dashboard:** how sales are going at a glance, and the follow-ups to do.
- **Organizations:** the companies we do business with.
- **Contacts:** the people we deal with, each with a status of lead, qualified or customer. A lead is a contact with the lead status, so there's no separate list of leads.
- **Deals:** the potential sales, each with a stage, a value and a close date.
- **Pipeline:** the deals as cards on a board, with one column for each stage.

Every page also has a search box, which finds any organization, contact or deal by name, and a menu under the person's initials, with the theme and Sign out.

An organization has many contacts and many deals. A deal can have one organization and one main contact. An activity is a note, call or email logged on a contact or a deal, and can have a follow-up date. Each of the four shows who added it.

It runs in two ways. The shared app is the one the team uses, on Render. A local copy runs on one computer, with the sample data and made-up teammates, for development and the tests.

The dashboard, the pipeline board, quick record keeping and reliable follow-ups matter equally: none is to be traded away for another.

## Area files

Each file is in `docs/specs/`.

| File | Part | Covers | IDs |
| --- | --- | --- | --- |
| `app.md` | Requirements | What holds on every screen: navigation, the top bar, saving, shared data, empty and failed states, today's date, and the theme | `ALL` |
| `accounts.md` | Requirements | Signing in and out, people's names and initials, the user menu, and who added and changed each record | `AUTH`, `MENU`, `WHO` |
| `search.md` | Requirements | The search box in the top bar | `FIND` |
| `records.md` | Requirements | Organizations, contacts and deals as records: their tables, record pages, forms and deleting. Also an activity's form and deleting one | `TAB`, `PAGE`, `EDIT`, `DEL` |
| `deals.md` | Requirements | Changing a deal's stage: its probability, its closing date and when it's late | `STG` |
| `pipeline.md` | Requirements | The pipeline board: its columns, cards, moves and totals | `PIPE` |
| `activities.md` | Requirements | Activities, follow-ups and timelines | `ACT` |
| `dashboard.md` | Requirements | The dashboard's figures, charts, funnel, follow-ups and recent activity | `DASH` |
| `running.md` | Requirements | The local copy, resetting and the sample data, then the shared app: its settings, `npm start` and Render | `RUN` |
| `decisions.md` | Design | The choices that shape the design | `DEC` |
| `architecture.md` | Design | How the parts fit together, including sign-in and tokens, the libraries and the code layout | `ARCH`, `LIB`, `CODE` |
| `data.md` | Design | The database's tables and its rules, the two databases, migrations and row-level security | `DATA` |
| `api.md` | Design | The API's paths and its rules, including who may call it | `API` |
| `look.md` | Design | The colors, fonts and wording, in light and dark mode | `LOOK` |
| `layout.md` | Design | Where things sit: the navigation, the top bar, the dashboard, the pipeline board, a record's page and the sign-in screen | `LAY` |
| `testing.md` | Testing | What each kind of test covers, what no test may touch, and checking by eye | `TEST` |

## Not in the product

`OUT-1` Accountable has none of these today:

- Roles and permissions: everyone who can sign in can do everything
- A sign-up page, a password reset, or signing in with Google or a magic link
- A history of who did what, beyond who added each record and who last changed it
- Other people's changes appearing by themselves, before the page next loads its data
- Moving the data in a local database to Supabase
- Backups or other protection for real customer data
- A layout for phones
- AI features
- Email, calendar or phone integrations
- Currencies other than US dollars
- Reports beyond the dashboard
- Tags, custom fields or changes to the pipeline's stages
- Importing or exporting data
- Paging, undo, bulk edits or saved filters
