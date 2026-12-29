# Plan: dark mode

How to build the dark mode that `docs/spec.md` describes. Read `intent.md` beside this file and the spec first: the spec holds the rules and the stage colors, and this plan doesn't repeat them. IDs such as `LOOK-9` are the spec's.

## Files that change

The backend, the API and the database don't change, and there are no new dependencies. `docs/spec.md` is already up to date.

### How it works

- **Colors:** each token in `theme.css` holds both of its values on one line, with CSS's own `light-dark()`, such as `--color-page: light-dark(#f0f4f5, #04232e)`. `color-scheme` picks between them, and also turns date pickers and scrollbars dark.
- **Mode:** `data-mode` on the `<html>` element is `light` or `dark`, and `theme.css` turns it into `color-scheme`. A short script in `index.html` sets it from local storage before anything is drawn, and the toggle changes both.
- **Components** name a token and never a mode, so there are no `dark:` classes.

This was tried in Chrome on December 29, 2026, in a throwaway copy with two of the tokens. With `main.tsx` held back, the page was already dark. Changing `data-mode` alone switched it, and see-through colors such as `bg-ink/45` followed.

### Setup and the toggle

| File | Change |
| --- | --- |
| `frontend/src/theme.css` | The tokens below, `color-scheme`, tokens in place of `white` and fixed colors in the utilities, and new `nav-item` and `nav-icon` utilities |
| `frontend/index.html` | The script that sets the mode, then a `<link>` to `/src/theme.css` |
| `frontend/src/main.tsx` | No longer imports `theme.css` |
| `frontend/src/lib/mode.ts` | New: `type Mode = 'light' \| 'dark'`, `currentMode(): Mode` and `setMode(mode: Mode): void` |
| `frontend/src/components/ModeToggle.tsx` | New: `ModeToggle`, a button with no props |
| `frontend/src/components/Shell.tsx` | The toggle after Pipeline, inside the `<nav>`. The shared classes move to `nav-item` and `nav-icon`. The current section's icon is `on-green` |

### Components that change color

| File | Change |
| --- | --- |
| `components/FormDialog`, `components/DeleteDialog` | The veil is `shade` |
| `components/SelectField` | The list is `raised`, and its shadow `shade` |
| `components/DoneButton` | The ring is `circle`, and the tick `on-green` when done or hovered |
| `components/Notice` | Text and the hovered Dismiss button are `on-ink` |
| `components/RecordPage`, `components/RecordTable` | Edit, Delete and the search box are `panel` |
| `pages/contacts/StatusFilter` | The filter is `panel`, and the chosen status's text `on-ink` |
| `pages/pipeline/Card` | The card is `panel`, and its shadow `shade` |
| `pages/pipeline/Column` | The header's text is `on-stage`, replacing the `ON_DARK` list. The plus button is `panel`, and `on-ink` when hovered |
| `pages/dashboard/FollowUps` | Today's row and its ring are `on-green` |
| `pages/dashboard/MonthlyCharts` | The rings around the line's last point and the one being pointed at are `panel` |
| `pages/dashboard/OpenPipeline` | The key takes Won's two colors, through `data-stage="won"`. They're its colors today |
| `pages/dashboard/SalesFunnel` | A label inside its band is `on-stage`, replacing the `LIGHT_TEXT` list. The thin lines are `guide` |

### Tests and docs

`frontend/src/theme.test.ts`, `frontend/src/components/ModeToggle.test.tsx` and `e2e/mode.spec.ts` are new. `docs/STATUS.md` is updated, and four screenshots are added to `docs/changes/dark-mode/`.

### Added after the build

| File | Change |
| --- | --- |
| `frontend/vite.config.ts` | The app's default port is 5200 instead of 5173, which another of the owner's projects uses. It isn't part of dark mode: the owner asked for it on December 29, 2026. `docs/spec.md` (`RUN-2`, `ARCH-1`) and `docs/STATUS.md` give the new address |

### Tokens

Stage colors, their tints and their small text come from `LOOK-7` and `LOOK-9`. The rest:

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `page` | `#f0f4f5` | `#04232e` | The page, form fields, quiet buttons and hovered rows |
| `panel` (new) | `#ffffff` | `#000000` | Panels, cards, and controls that sit on the page or a column |
| `raised` (new) | `#ffffff` | `#073b4c` | Dialogs and select lists |
| `ink` | `#073b4c` | `#cdd8db` | Text, the line and bar charts, messages and tips |
| `on-ink` (new) | `#ffffff` | `#073b4c` | Text on `ink` |
| `muted` | `#4f6b75` | `#8fa3ab` | Secondary text |
| `line` | `#dfe6e9` | `#222f33` | Chart grids and hovered buttons |
| `guide` (new) | `#c3d0d4` | `#4f6b75` | The funnel's thin lines |
| `circle` (new) | `#b7c6cb` | `#4f6b75` | The circle that marks a follow-up done |
| `shade` (new) | `#073b4c` | `#000000` | Shadows, and the veil behind a dialog |
| `green` | `#06d6a0` | same | Main buttons, the current section and today's follow-ups |
| `green-hover` (new) | `#05c290` | same | A hovered main button |
| `on-green` (new) | `#073b4c` | same | Text and icons on `green` |
| `alert` | `#ef476f` | same | The Delete button |
| `alert-hover` (new) | `#c01f4a` | same | A hovered Delete button |
| `on-alert` (new) | `#ffffff` | same | Text on `alert` |
| `alert-text` | `#c01f4a` | `#f591a9` | Late and overdue text |
| `alert-tint` | `#fde4ea` | `#611d2d` | The Late badge and a form's error |
| `cerulean` | `#118ab2` | same | The outline around what has the focus |

Each stage also gets `--stage-on`, used as `on-stage`, for text on its main color: `#073b4c` for New, Qualified and Proposal, `#ffffff` for Negotiation and Lost, and `light-dark(#ffffff, #073b4c)` for Won.

## Order of work

Three phases. Each leaves the app working and its tests passing, so each is a good place to commit. The owner makes the commits.

In each phase, write the tests first and watch them fail. Use `npm run check:quick` while working.

### Choices the spec leaves open

| Question | Choice |
| --- | --- |
| The toggle's name for screen readers and tests | "Switch to dark mode" or "Switch to light mode". The label on screen stays "Dark" or "Light". A test that looks for a button named "Light" would also find "Delete LED lighting refit" |
| The name in local storage | `accountable-mode`. Any other project run on the same port shares the same storage, so a plain `mode` could clash |
| Anything stored other than `dark` | Light mode |
| A second window that's already open | It keeps its mode until it's reloaded |

### Phase 1: the colors

Covers CODE-3, DEC-1, DEC-2, LAY-11, LOOK-2, LOOK-3, LOOK-4, LOOK-7 and LOOK-9 to LOOK-15.

1. Before changing anything, take the "before" screenshots described in Proof.
2. Write `theme.test.ts`. It fails, because there are no dark values yet.
3. Give `theme.css` the tokens above. Set `color-scheme` to `light` on `:root`, and to `dark` on `:root[data-mode='dark']`.
4. Change the components, one row of the table at a time.
5. Take the screenshots again and compare them.

**Done when** light mode is identical in every screenshot, `theme.test.ts` passes, and this finds nothing (today it finds 19 lines):

```sh
grep -rnE "(-|\"|')(white|black)\b|#[0-9a-fA-F]{3,8}\b|dark:|shadow-ink|bg-ink/" frontend/src --include='*.tsx' --exclude='*.test.tsx'
```

### Phase 2: the toggle

Covers ALL-2, ALL-7, ALL-8, ARCH-4, DEC-8, LAY-2, LAY-19, LOOK-1, OUT-1 and TEST-3.

1. Write `ModeToggle.test.tsx` and `mode.spec.ts`.
2. Write `mode.ts`. `currentMode()` reads `data-mode`, and `setMode(mode)` sets it and stores it.
3. In the head of `index.html`, add a plain script, not a module, that sets `data-mode` from local storage. After it, link `/src/theme.css`, and remove the import from `main.tsx`. Today `npm run dev` adds the styles only once the app's code has run, so a dark page would be white first. The browser waits for a linked stylesheet before it draws.
4. Add `nav-item`, `nav-icon` and `ModeToggle`, and put the toggle after Pipeline.
5. Compare light mode with the "before" screenshots again, with the toggle covered, because this phase changes how the styles load and the links' classes.

**Done when** both new test files pass, along with every test that was there before, and only the toggle differs in light mode.

### Phase 3: finish

Covers LAY-1 and TEST-4.

1. Look at everything under By eye in Proof, and fix what it shows.
2. Take the four screenshots, 1440 pixels wide and the full page, from a copy of the app on its own database: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`.
3. Update `docs/STATUS.md` and run `npm run check`.
4. Show the owner the screenshots.

**Done when** the owner approves the look and all three success criteria in `intent.md` are met.

## Risks

The riskiest step is Phase 1, because it touches 15 components, counting Shell, and light mode mustn't change.

| Risk | What we do about it |
| --- | --- |
| **Light mode shifts slightly** | Compare it pixel for pixel, after Phase 1 and again after Phase 2 |
| **Text on a bright color turns pale in dark mode.** Today's follow-up, the current section's icon and the tick take their color from the text around them, so the search in Phase 1 can't find them | They're named in the table of components, and checked by eye |
| **`ink` used as a dark color.** Shadows and the veil would glow in dark mode. A hovered Delete button uses `alert-text`, which turns pale | `shade` and `alert-hover` |
| **A flash of white on a reload** | The script and the linked stylesheet, with a test that holds back the app's code |
| **Some contrasts have almost no slack:** the Lost badge in light mode is 4.505 to 1, and secondary text in a dark dialog 4.597 | `theme.test.ts` fails if a color changes too far. All the colors above were calculated and pass |
| **The name in local storage is in two places,** `index.html` and `mode.ts`, because the script runs before any module | `mode.spec.ts` fails if they differ, because the mode is lost on a reload |
| **The comparison gives false alarms,** because Chrome can smooth an edge differently from one run to the next | Take the "before" screenshots twice, and take any screen that differs again |
| **An old browser doesn't know `light-dark()`,** and shows no colors at all | Accepted. It has been in Chrome, Edge, Firefox and Safari since May 2024 |
| **The owner hasn't yet approved the dark colors that this plan adds** | They see them before the merge. Changing one is a one-line edit in `theme.css` |

### Decided against

- **Tailwind's `dark:` classes.** They would put a second color in each component, which `CODE-3` rules out.
- **A second block of dark values.** Each token would be in two places, and one could be forgotten.
- **A theme library or a React context.** Only the toggle needs to know the mode, and the browser does the rest.
- **Saving the mode in the database.** The page would have to wait for the API before it knew what to draw.

## Proof

| Success criterion in `intent.md` | Proof |
| --- | --- |
| 1. `npm run check` passes | Run it at the end of Phase 3 |
| 2. The toggle works and is remembered after a reload | `mode.spec.ts` |
| 3. Screenshots in both modes | The four files from Phase 3 |

### Unit tests, Vitest

`theme.test.ts` reads the colors from `theme.css` with `readFileSync` and calculates their contrast, in both modes (DEC-2, LOOK-7, LOOK-9, LOOK-11, LOOK-13):

| At least | Text | Behind it |
| --- | --- | --- |
| 4.5 to 1 | `ink` | `page`, `panel`, `raised`, `line` and every stage's tint |
| 4.5 to 1 | `muted` | `page`, `panel` and `raised` |
| 4.5 to 1 | `alert-text` | `panel`, `line` and `alert-tint` |
| 4.5 to 1 | `on-ink` | `ink` |
| 4.5 to 1 | `on-green` | `green` and `green-hover` |
| 4.5 to 1 | Each stage's small text | Its tint and `panel` |
| 3 to 1 | `on-alert` | `alert` and `alert-hover` |
| 3 to 1 | `on-stage` | Each stage's main color |

`ModeToggle.test.tsx` clears local storage and `data-mode` before each test (ALL-7, LAY-19):

- It shows "Dark" at first. A click sets `data-mode` to `dark`, stores `dark` as `accountable-mode` and shows "Light". Another click goes back, and stores `light`.
- When the page opens in dark mode, it shows "Light".

### End-to-end tests, Playwright in Chrome

All in `mode.spec.ts`. Each test gets a new browser profile, so the first also proves that another browser starts in light mode.

| Test | What it proves | Covers |
| --- | --- | --- |
| The toggle switches every page | On a device set to dark, the app opens in light mode. After switching, the five sections, a record page and an address with no page all have a `#04232E` background and the toggle. Won's header is `#CDD8DB` with `#073B4C` text, and a dialog is `#073B4C` | ALL-7, DEC-1, LOOK-2, LOOK-11, LOOK-12, OUT-1 |
| The mode is remembered | Dark mode is still there after a reload, and after the data is reset. After switching back, so is light mode. Switching keeps the text typed in a search box | ALL-2, ALL-8, DEC-8 |
| A dark page never shows light mode first | With dark mode stored and `main.tsx` held back, the background is already `#04232E` while the page has no app in it. The request is delayed, not blocked, so the console stays free of errors | ALL-8, ARCH-4 |

### Light mode is unchanged

A script outside the repo takes these at 1440 pixels wide, from a copy of the app on its own ports and a scratch database, and compares them pixel for pixel:

- The five sections, one record page of each kind, and an address with no page.
- A form, a form with an open select list, a form that failed to save and a delete dialog.
- The message about a failed save, the tips on a chart and on the funnel, and a hovered table row.

The database must stay the same throughout. If the day changes, take both sets again, with the old code from `git archive`.

### By eye

In Chrome, at 1280 and 1440 pixels wide, with the console open. Everything in the list above in dark mode, and also:

- An empty dashboard, an empty pipeline column and a table with no matches.
- A card while it's dragged, over its own column and over another.
- Every kind of button and link when hovered and when reached with the Tab key, including the toggle and Delete.
- Today's follow-up, the current section's icon, a ticked Done circle and a follow-up marked done in a timeline.
- A date picker, a ticked Done box and the scrollbars.
- A funnel label that falls outside its band.
- Switching the mode on each section, back and forth.
