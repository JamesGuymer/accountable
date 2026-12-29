# Plan: dark mode

How to build the dark mode that `docs/spec.md` describes. Read `intent.md` beside this file and the spec first: the spec holds the rules and most of the colors, and this plan doesn't repeat them. IDs such as `LOOK-9` are the spec's.

## Approach

- **Colors:** each token in `theme.css` holds both of its values on one line, with CSS's own `light-dark()`, such as `--color-page: light-dark(#f0f4f5, #04232e)`. `color-scheme` picks between them, and also turns the browser's date pickers and scrollbars dark.
- **Mode:** `data-mode` on the `<html>` element is `light` or `dark`, and one rule in `theme.css` turns it into `color-scheme`. A short script in `index.html` sets it from local storage before anything is drawn. The toggle changes both.
- **Components** name a token and never a mode, so there are no `dark:` classes.

No new dependencies.

This was tried in a throwaway copy on December 29, 2026, in Chrome with the sample data. Light mode was identical, pixel for pixel, in 16 screens and states. The page was already dark before the app's code ran, and stayed dark after a reload.

## Files that change

| File | Change |
| --- | --- |
| `frontend/src/theme.css` | The tokens below, `color-scheme`, and `nav-item` and `nav-icon` utilities for the navigation's links and the toggle |
| `frontend/index.html` | The script that sets the mode, then a `<link>` to `/src/theme.css` |
| `frontend/src/main.tsx` | No longer imports `theme.css` |
| `frontend/src/lib/mode.ts` | New: `Mode`, `currentMode()` and `setMode(mode)` |
| `frontend/src/components/ModeToggle.tsx` | New: the toggle |
| `frontend/src/components/Shell.tsx` | The toggle below the links, and tokens |
| `DeleteDialog`, `DoneButton`, `FormDialog`, `Notice`, `RecordPage`, `RecordTable`, `SelectField` in `components/` | Tokens in place of white, fixed colors and Midnight used as a background |
| `Card`, `Column`, `StatusFilter`, `FollowUps`, `MonthlyCharts`, `OpenPipeline`, `SalesFunnel` in `pages/` | The same |
| `frontend/src/theme.test.ts`, `frontend/src/components/ModeToggle.test.tsx`, `e2e/mode.spec.ts` | New tests, under Proof |
| `docs/STATUS.md`, and four screenshots in `docs/changes/dark-mode/` | At the end |

The backend, the API and the database don't change. `docs/spec.md` is already up to date.

### Tokens

Stage colors, tints and small text come from `LOOK-7` and `LOOK-9`. The rest:

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `page` | `#f0f4f5` | `#04232e` | The page, form fields and quiet buttons |
| `panel` (new) | `#ffffff` | `#000000` | Panels, cards, the search box, the status filter, buttons on the page or a column, and the ring around the line chart's last point |
| `raised` (new) | `#ffffff` | `#073b4c` | Dialogs and select lists |
| `ink` | `#073b4c` | `#cdd8db` | Text, the line and bar charts, messages and tips |
| `on-ink` (new) | `#ffffff` | `#073b4c` | Text on `ink` |
| `muted` | `#4f6b75` | `#8fa3ab` | Secondary text |
| `line` | `#dfe6e9` | `#222f33` | Chart grids and hovered buttons |
| `guide` (new) | `#c3d0d4` | `#4f6b75` | The funnel's thin lines |
| `circle` (new) | `#b7c6cb` | `#4f6b75` | The circle that marks a follow-up done |
| `shade` (new) | `#073b4c` | `#000000` | Shadows, and the veil behind a dialog |
| `green` | `#06d6a0` | same | |
| `green-hover` (new) | `#05c290` | same | A hovered main button |
| `on-green` (new) | `#073b4c` | same | Text and icons on `green` |
| `alert` | `#ef476f` | same | |
| `alert-hover` (new) | `#c01f4a` | same | A hovered Delete button |
| `on-alert` (new) | `#ffffff` | same | Text on `alert` |
| `alert-text` | `#c01f4a` | `#f591a9` | Late and overdue text |
| `alert-tint` | `#fde4ea` | `#611d2d` | The Late badge and a form's error |
| `cerulean` | `#118ab2` | same | The outline around what has the focus |

Each stage also gets `--stage-on`, used as `on-stage`, for text on its main color: `#073b4c` for New, Qualified and Proposal, `#ffffff` for Negotiation and Lost, and `light-dark(#ffffff, #073b4c)` for Won. It replaces the lists of stages in `Column.tsx` and `SalesFunnel.tsx`.

### Choices the spec leaves open

| Question | Choice |
| --- | --- |
| The toggle's name for screen readers and tests | "Switch to dark mode" or "Switch to light mode". The label on screen stays "Dark" or "Light". A test that looks for a button named "Light" would also find "Delete LED lighting refit" |
| The name in local storage | `accountable-mode`. Other projects that run on `localhost:5173` share the same storage, so a plain `mode` could clash |
| Anything stored other than `dark` | Light mode |
| A second window that's already open | It keeps its mode until it's reloaded |
| The key above the open pipeline's bars | It takes Won's two colors, which are its colors today, so it needs no token of its own |

## Order of work

Three phases. Each leaves the app working and its tests passing, so each is a good place to commit. The owner makes the commits.

Write each phase's tests first and watch them fail. Use `npm run check:quick` while working.

### Phase 1: the colors

Covers CODE-3, DEC-1, DEC-2, LAY-11, LOOK-2, LOOK-3, LOOK-4, LOOK-7, LOOK-9, LOOK-10, LOOK-11, LOOK-12, LOOK-13, LOOK-14, LOOK-15.

1. Write `theme.test.ts`. It fails, because there are no dark values yet.
2. Give `theme.css` the tokens above. Set `color-scheme` to `light` on `:root`, and to `dark` on `:root[data-mode='dark']`.
3. Replace every white, fixed color and misused `ink` in the components with its token. Two are easy to miss: the shadows on the select list and a dragged card use `ink`, and would glow in dark mode, and a hovered Delete button uses `alert-text`, which turns pale.
4. Compare light mode with the code before this change, as described in Proof.

**Done when** light mode is identical in every screen and state, `theme.test.ts` passes, and this finds nothing:

```sh
grep -rnE "(-|\"|')(white|black)\b|#[0-9a-fA-F]{3,8}\b|dark:" frontend/src --include='*.tsx' --exclude='*.test.tsx'
```

### Phase 2: the toggle

Covers ALL-2, ALL-7, ALL-8, ARCH-4, DEC-8, LAY-2, LAY-19, LOOK-1, OUT-1, TEST-3.

1. Write `ModeToggle.test.tsx` and `mode.spec.ts`.
2. Write `mode.ts`. `currentMode()` reads `data-mode`, and `setMode(mode)` sets it and stores it.
3. In the head of `index.html`, add a plain script, not a module, that sets `data-mode` from local storage, with `light` when there's nothing there. After it, link `/src/theme.css`, and remove the import from `main.tsx`. Today `npm run dev` adds the styles only once the app's code has run, so a dark page would first be white. The browser waits for a linked stylesheet before it draws.
4. Move the classes that the navigation's links share into `nav-item` and `nav-icon`, and add `ModeToggle` below the links, outside the `<nav>`, because it isn't a link to a page.

**Done when** both new test files pass, along with every test that was there before.

### Phase 3: finish

Covers LAY-1, TEST-4.

1. Look at everything under By eye in Proof, and fix what it shows.
2. Take the four screenshots, 1440 pixels wide and the full page, from a copy of the app on its own database: `dashboard-light.png`, `dashboard-dark.png`, `pipeline-light.png` and `pipeline-dark.png`.
3. Update `docs/STATUS.md` and run `npm run check`.
4. Show the owner the screenshots for approval.

**Done when** the owner approves the look and all three criteria in `intent.md` are met. Then come the review against `docs/REVIEW.md` and `docs/IMPROVE.md`, before the merge.

## Risks

The riskiest step is Phase 1, because it touches 15 components and light mode mustn't change.

| Risk | What we do about it |
| --- | --- |
| **Light mode shifts slightly** | Compare it pixel for pixel. The Lost badge has no slack, at 4.50 to 1, and `theme.test.ts` checks it from now on |
| **The comparison gives false alarms.** Chrome smooths a few edges differently from one run to the next. In the trial, the old code once differed from itself | Take the old code's screenshots twice. Take any screen that differs again, and count it only if it differs every time |
| **A flash of white on a reload** | The script and the linked stylesheet, with a test that holds back the app's code |
| **An old browser doesn't know `light-dark()`,** and shows no colors at all | Accepted. It has been in Chrome, Edge, Firefox and Safari since May 2024 |
| **Text on a bright color turns pale in dark mode,** such as today's follow-up on Sea Green | The `on-` tokens, each checked in `theme.test.ts` |
| **The dark colors were worked out from contrast, and not yet approved** | The owner sees them before the merge. Changing one is a one-line edit in `theme.css` and the same in `LOOK-9` |

### Decided against

- **Tailwind's `dark:` classes.** They would put a second color in each component, which `CODE-3` rules out.
- **A second block of dark values.** Each token would be in two places, and one could be forgotten.
- **A theme library or a React context.** Only the toggle needs to know the mode, and the browser does the rest.
- **Saving the mode in the database.** The page would have to wait for the API before it knew what to draw.

## Proof

| Criterion in `intent.md` | Proof |
| --- | --- |
| 1. `npm run check` passes | Run it at the end of Phase 3 |
| 2. The toggle works and is remembered | `mode.spec.ts` |
| 3. Screenshots in both modes | The four files from Phase 3 |

### Tests

| File | Tests | Covers |
| --- | --- | --- |
| `theme.test.ts` | Reads the colors from `theme.css` with `readFileSync`, because Vitest gives an empty string for an imported stylesheet. In both modes, at least 4.5 to 1 for: `ink` on `page`, `panel`, `raised`, `line` and every stage's tint; `muted` on `page`, `panel` and `raised`; `alert-text` on `panel`, `line` and `alert-tint`; `on-ink` on `ink`; `on-green` on `green`; and each stage's small text on its tint and on `panel`. At least 3 to 1 for `on-alert` on `alert`, and `on-stage` on each stage's main color | DEC-2, LOOK-7, LOOK-9, LOOK-11, LOOK-13 |
| `ModeToggle.test.tsx` | It starts by offering "Dark". Clicking it sets `data-mode` to `dark`, stores `dark` and offers "Light", and clicking again goes back. When the page opens in dark mode, it offers "Light" | ALL-7, LAY-19 |
| `mode.spec.ts` | The app opens in light mode on a device set to dark. After switching, each of the five sections, a record page and an address with no page has a dark background and the toggle. A dialog is Midnight. Dark mode is still there after a reload and after the data is reset, and so is light mode after switching back | ALL-7, ALL-8, LOOK-2, LOOK-12, OUT-1 |
| `mode.spec.ts` | With dark mode stored and `main.tsx` held back, the page is already `#04232E` before the app appears. Holding the request back, instead of blocking it, keeps the console free of errors | ALL-8, ARCH-4 |

### Light mode is unchanged

At the end of Phase 1, before there's a toggle, run the old code and the new code side by side against one scratch database, so that they show the same data. Export the old code with `git archive`. Take a screenshot of each of these from both, and compare them:

- The five sections, one record page of each kind, and an address with no page.
- A form, a form with an open select list, a form that failed to save and a delete dialog.
- The message about a failed save, the tips on a chart and on the funnel, and a hovered table row.

The script stays out of the repo. Run four pages at a time, so that it finishes in under a minute.

### By eye

In Chrome, at 1280 and 1440 pixels wide, with the console open. Everything in the list above in dark mode, and also:

- An empty dashboard, an empty pipeline column and a table with no matches.
- A card while it's dragged, over its own column and over another.
- Every button and link when hovered and when reached with the Tab key, including the toggle and Delete.
- A date picker, a ticked Done box and the scrollbars.
- A funnel label that falls outside its band.
- Switching the mode on each section, back and forth.
