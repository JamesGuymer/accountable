# Spec: Dashboard

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

| ID | Part | Shows |
| --- | --- | --- |
| DASH-1 | Headline figures | Open pipeline, expected revenue, revenue won this month, deals won this month |
| DASH-2 | Line chart | Revenue won in each of the last 12 months, including this one |
| DASH-3 | Bar chart | Deals won in each of the last 12 months, including this one |
| DASH-4 | Pipeline visual | Total value and expected revenue at each open stage |
| DASH-5 | Sales funnel | The value of the deals that reached each stage, from New to Won, and the share of it that moved on to the next stage. It covers every deal, however old |
| DASH-6 | Follow-ups | Every one not done, with overdue first, then soonest first. Each links to its contact or deal and can be marked done here |
| DASH-7 | Recent activity | The 10 latest activities and stage changes, each linked to its contact or deal. An activity dated in the future waits until then. An activity also shows who added it (`WHO-3`) |

- `DASH-8` Won deals and revenue count in the month of their closing date. A month with none shows zero.
- `DASH-9` In the funnel, a deal counts in the furthest open stage it has reached and every stage before it. A won deal counts in all of them and in Won. A lost or reopened deal doesn't count in Won.
- `DASH-10` A follow-up is overdue when its date is before today. One due today is labelled "Today".
