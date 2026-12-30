# Spec: Everywhere

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `ALL-1` A navigation bar links to Dashboard, Organizations, Contacts, Deals and Pipeline. The app opens on the dashboard.
- `ALL-2` Every change is saved to the database as it's made, and survives a refresh and a restart. The one exception is the choice of light or dark mode, which the browser keeps (`ALL-8`).
- `ALL-3` If a change can't be saved, the app says so and shows the last saved data. A form that fails keeps what was typed.
- `ALL-4` A screen, table, column or timeline with nothing in it says so and offers the way to add something.
- `ALL-5` "Today" is the date on the computer Accountable runs on. A page left open overnight moves on to the new day by itself.
- `ALL-6` A page that can't load says why and offers to try again. An address with no page, or whose record no longer exists, says so and offers a way back.
- `ALL-7` A toggle on every page switches the whole app between light and dark mode at once, including charts, dialogs and messages. The app starts in light mode, whatever the device's own setting.
- `ALL-8` The browser remembers the mode, so it survives a refresh and a restart. A page opened in dark mode never shows light mode first. `npm run seed` doesn't change the mode, and another browser starts in light mode.
