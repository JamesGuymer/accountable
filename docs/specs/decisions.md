# Spec: Decisions

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

Choices that shape the design. The other area files have the detail.

- `DEC-1` **Stage colors:** the four open stages take the brand order (New Sea Green, Qualified Marigold, Proposal Coral, Negotiation Cerulean). Won is Midnight in light mode and Sea Mist in dark mode, where Midnight would almost disappear. Lost is a muted grey-blue. Raspberry is only for late, overdue and Delete.
- `DEC-2` **Readable text:** in both modes, small text has a contrast of at least 4.5 to 1 with what's behind it, and large or bold text at least 3 to 1. White on Cerulean or Raspberry is only for large or bold text, because the contrast is too low when small. Small badges use a pale tint with a darkened version of the color or, in dark mode, a deep tint with a lightened version.
- `DEC-3` **Reopened deals in the funnel:** a deal counts in Won only while it is won. Once reopened, it counts up to its furthest open stage.
- `DEC-4` **Drag and drop:** `@dnd-kit/react`, pinned to an exact version because it hasn't reached version 1.
- `DEC-5` **Deal values:** whole US dollars, with no cents.
- `DEC-6` **Dashboard period:** the monthly charts cover the last 12 months including this one. The funnel covers every deal.
- `DEC-7` **Layout:** on December 26, 2026 the project's owner chose the dashboard of mockup 2 and the pipeline board of mockup 3, which they preferred to mockup 2's, with a new top-down funnel in place of mockup 2's steps.
- `DEC-8` **Remembering the mode:** the browser keeps it, because it's a display preference, and the database is for the business's records. The page can then be drawn in the right mode without waiting for the API.
