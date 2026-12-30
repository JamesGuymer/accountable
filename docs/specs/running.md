# Spec: Starting, resetting and sample data

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

- `RUN-1` **Set up once, online:** install Node.js and uv, then run `npm install` and `uv sync`. `docs/STATUS.md` gives the steps.
- `RUN-2` **Start:** `npm run dev`, then open `http://localhost:5200`. This works offline.
- `RUN-3` **Reset:** `npm run seed` replaces all the data with the sample data, even while the app is running.
- `RUN-4` A new database is filled with the sample data. An existing one is never refilled, even if everything in it has been deleted.
- `RUN-5` The sample has about 25 organizations in at least six industries, 50 contacts, 70 deals and 120 activities. Its dates are counted from the day it's loaded.
- `RUN-6` It includes deals won in each of the last 12 months, some won and some lost in the last 30 days, at least three late deals, and follow-ups that are overdue, due today and due soon. Lost deals have a history that shows how far they got.
- `RUN-7` The commands are the same on Mac, Linux and Windows.
