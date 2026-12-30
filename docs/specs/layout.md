# Spec: Layout

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

`LAY-1` `docs/mockups/4-day-book-board.html` shows the dashboard and the pipeline as designed, with a screenshot of each beside it, in light mode only. It was made before the top bar. If it and the spec disagree, the spec wins. Mockups 1 to 3 are kept only as a record.

- `LAY-2` **Navigation** runs down the left side, with an icon above each name. The current section's icon is on Sea Green.
- `LAY-3` **The dashboard's heading** is today's date. Beside it, a line in Instrument Serif says how many follow-ups are overdue and due today, such as "Three follow-ups are overdue and one is due today." It leaves out whichever there are none of, and says so if there are neither. Numbers are words up to nine.
- `LAY-4` **The dashboard has three columns:** what has happened, where things stand and what to do next.
  - `LAY-5` **Left:** recent activity, grouped by day, with the day's number large.
  - `LAY-6` **Middle:** the headline figures, the open pipeline by stage, revenue and deals won, and the sales funnel, in that order.
  - `LAY-7` **Right:** the follow-ups, each with its day's number large. Overdue ones are in Raspberry, today's are on Sea Green, and a circle marks one done.
- `LAY-8` **Open pipeline by stage** is one bar for each open stage: the pale part is the total value and the solid part the expected revenue.
- `LAY-9` **Revenue and deals won** share one panel, with the line chart above the bar chart and one row of months under both.
- `LAY-10` **The sales funnel** narrows from New at the top to Won at the bottom.
  - `LAY-11` Each stage is a band in its own color, with its name and value inside. A label that doesn't fit goes to the right of its band, in the main text's color.
  - `LAY-12` The top of each band is as wide as the stage's value. One smooth curve runs down each side, and Won is the straight spout.
  - `LAY-13` Thin lines lead from the joins to the share of the value that moved on, such as "87% moved on". A stage with no value has no share.
- `LAY-14` **The pipeline board** has a column for each stage, all the same height. A solid header holds the stage's name and total value, and the pale column below holds the number of deals, the expected revenue, a plus button to add a deal and the cards.
- `LAY-15` **Each card's block** sits along its bottom edge. Its width is the deal's value compared with the largest on the board, and it's filled from the bottom up to the probability of close. A won deal's block is full and a lost deal's is empty.
- `LAY-16` **In windows narrower than 1400 pixels,** the headline figures sit two by two.
- `LAY-17` **Pointing at** a chart, a pipeline bar, a funnel band or a card's block shows its figures.
- `LAY-18` **A record's page** has its details on the left, and its timeline or linked records on the right. A contact's deals are under their details.
- `LAY-20` **The top bar** runs across the top of every page, beside the navigation and above the page's heading. The search box is at its left, 420 pixels wide, and the initials button is at its right.
- `LAY-21` **The search results** open under the box, at its width, over the page. Each result is one line, with its name on the left and its detail on the right.
- `LAY-22` **The user menu** opens under the initials button, in line with its right edge. From the top it has the name and email, Theme with its three choices, then Sign out. Space separates the three parts, not lines.
- `LAY-23` **The sign-in screen** has no navigation and no top bar. Its panel is 400 pixels wide, in the middle of the window, and holds the name and its line, Email, Password and Sign in. In the local copy, the made-up teammates are listed under the button.
- `LAY-24` **Added by and Last changed by** are the last two details on a record's page. Who added an activity follows its date in a timeline, and its time in recent activity.
