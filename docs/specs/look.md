# Spec: Look

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

`LOOK-1` The look follows the brand skill, which takes priority over any general design guidance. It has a light mode and a dark mode, for screens 1280 pixels wide and up. Where a statement names no mode, it's for both.

- `LOOK-2` **Surfaces:** in light mode the page is `#F0F4F5`, with white panels and cards. In dark mode the page is `#04232E`, with black ones, `#000000`. Panels and cards are rounded, with no outline, no border on a single edge and no line across the top of the page. The pipeline's columns are the one exception to white and black: they use their stage's colors. Gradients are used sparingly, if at all.
- `LOOK-3` **Text:** Midnight `#073B4C` in light mode and Sea Mist `#CDD8DB` in dark mode, in Instrument Sans. Money, dates, percentages and counts are in JetBrains Mono. A number within a phrase, such as "6 deals", stays in Instrument Sans. Instrument Serif is only for the line beside the dashboard's heading.
- `LOOK-4` **Main buttons:** Sea Green with Midnight text. A Delete button in a dialog is Raspberry with bold white text.
- `LOOK-5` **Wording:** plain business English, with short labels and no exclamation marks. Money always has its currency, such as "$48,000", or "$48k" on a chart.
- `LOOK-6` **Late and overdue** use Raspberry with a word beside it, so color is never the only signal.

`LOOK-7` The colors in light mode:

| Used for | Color | Pale tint | Darkened for small text | Contrast on white |
| --- | --- | --- | --- | --- |
| New | `#06D6A0` | `#D2F6EB` | `#047A5C` | 5.33 |
| Qualified | `#FFC145` | `#FFEECA` | `#8A5A00` | 5.93 |
| Proposal | `#F78C6B` | `#FDE2D9` | `#B0431E` | 5.73 |
| Negotiation | `#118AB2` | `#D0E8F0` | `#0C6A89` | 6.11 |
| Won | `#073B4C` | `#CDD8DB` | Not needed | |
| Lost and secondary text | `#4F6B75` | `#DFE6E9` | Not needed | 5.69 |
| Late and overdue | `#EF476F` | `#FDE4EA` | `#C01F4A` | 5.94 |

`LOOK-8` A contact's status badge borrows a stage's colors: Negotiation's for Lead, Qualified's for Qualified and New's for Customer.

`LOOK-9` The colors in dark mode. Only Won's main color differs from light mode:

| Used for | Color | Deep tint | Lightened for small text | Contrast on black | Contrast on the deep tint |
| --- | --- | --- | --- | --- | --- |
| New | `#06D6A0` | `#023E2E` | `#6AE6C6` | 13.75 | 7.94 |
| Qualified | `#FFC145` | `#443312` | `#FFDA8F` | 15.68 | 9.07 |
| Proposal | `#F78C6B` | `#4F2D22` | `#FABAA6` | 12.64 | 7.30 |
| Negotiation | `#118AB2` | `#073B4C` | `#70B9D1` | 9.55 | 5.49 |
| Won | `#CDD8DB` | `#3C4041` | Not needed | 14.44 | 7.21 |
| Lost and secondary text | `#4F6B75` | `#222F33` | `#8FA3AB` | 7.99 | 5.25 |
| Late and overdue | `#EF476F` | `#611D2D` | `#F591A9` | 9.51 | 5.52 |

- `LOOK-10` **Tints:** wherever the spec calls part of the screen pale, dark mode uses the deep tint.
- `LOOK-11` **Text on a color** is the same in both modes: Midnight on Sea Green, Marigold and Coral, and white on Cerulean, Raspberry and Lost's grey-blue. On Won it's white in light mode and Midnight in dark mode.
- `LOOK-12` **Dialogs and the lists of choices they open** are white in light mode and Midnight in dark mode, where a black one would have no visible edge against the black panels behind it.
- `LOOK-13` **Messages about a failed save, the figures shown by pointing and the chosen status filter** are Midnight with white text in light mode, and Sea Mist with Midnight text in dark mode.
- `LOOK-14` **The line and bar charts** are drawn in the main text's color.
- `LOOK-15` **The browser's own parts,** such as date pickers and scrollbars, follow the mode too.
