# Intent: dark mode

## Problem

Accountable only has a light mode, and some people prefer a dark screen.

## Proposed outcome

A dark mode with a toggle on every page, across every section.

The toggle sits below the links in the left navigation, under Pipeline: a moon or sun icon with a short label, in the same style as the links.

## Constraints

- Light mode stays the default, and the app remembers the choice.
- The choice is kept in the browser, not the database, so `npm run seed` doesn't change it and another browser starts in light mode. It's applied before the page is first drawn, so a reload in dark mode never flashes light. This is an exception to `ALL-2`, which spec.md will say.
- Light mode looks exactly as it does today, apart from the toggle.
- Colors stay in one place, as tokens, with no scattered overrides.
- In dark mode the Won stage is Sea Mist `#CDD8DB` with Midnight text, wherever its color is used. Midnight, its color in light mode, almost disappears on the brand's dark surfaces.
- Text in dark mode meets the same contrast rules as spec.md.
- Charts, dialogs and messages follow the mode too.
- No new dependencies unless the plan makes the case for one.

## Not in this change

- Following the device's own dark mode setting.
- A layout for phones.

## Success criteria

1. npm run check passes.
2. A new end-to-end test proves that the toggle works and is remembered after a reload.
3. Screenshots of the dashboard and the pipeline in both modes are saved in docs/changes/dark-mode/.
