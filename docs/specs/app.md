# Spec: Everywhere

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `ALL-1` A navigation bar links to Dashboard, Organizations, Contacts, Deals and Pipeline. The app opens on the dashboard.
- `ALL-2` Every change is saved to the database as it's made, and survives a refresh and a restart. The one exception is the theme choice, which the browser keeps (`ALL-8`).
- `ALL-3` If a change can't be saved, the app says so and shows the last saved data. A form that fails keeps what was typed.
- `ALL-4` A screen, table, column or timeline with nothing in it says so and offers the way to add something.
- `ALL-5` "Today" is the date in the team's time zone. Accountable takes it from the computer it runs on, and from each person's browser for what the screen works out, so the two must share a time zone. On Render it's set in `render.yaml` (`RUN-12`). A page left open overnight moves on to the new day by itself.
- `ALL-6` A page that can't load says why and offers to try again. An address with no page, or whose record no longer exists, says so and offers a way back.
- `ALL-7` The theme choice in the user menu (`MENU-3`) switches the whole app at once, including charts, dialogs and messages. Light and Dark set the mode. System follows the device's own setting, and changes with it while the app is open. The app starts on Light, whatever the device's own setting.
- `ALL-8` The browser remembers the theme choice, so it survives a refresh, a restart and signing out, and it's the same for everyone who uses that browser. A page opened in dark mode never shows light mode first, and nor does the sign-in screen. `npm run seed` doesn't change the choice, and another browser starts on Light.
- `ALL-9` A top bar on every page holds the search box (`FIND-1`) and the user menu (`MENU-1`).
- `ALL-10` Everyone works on the same data. Another person's change shows the next time a page loads its data: when it's opened, when its window is returned to, or after a save of your own.
