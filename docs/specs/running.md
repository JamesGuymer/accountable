# Spec: Running, sample data and deploying

Part of the spec. `docs/spec.md` has the summary of the whole product and the index of the area files.

Accountable runs in two ways (`DEC-9`). The **local copy** is on this computer, with its own database and made-up teammates. The **shared app** uses Supabase, on Render or on this computer.

## The local copy and the sample data

- `RUN-1` **Set up once, online:** install Node.js and uv, then run `npm install` and `uv sync`. `docs/STATUS.md` gives the steps.
- `RUN-2` **Start:** `npm run dev`, then open `http://localhost:5200` and sign in as a made-up teammate (`AUTH-11`). This works offline. It never reads `.env` or touches Supabase. The tests and ui-check use it.
- `RUN-3` **Reset:** `npm run seed` replaces all the local copy's data with the sample data, even while the app is running. It works on the local copy unless `DATABASE_URL` is set in its own environment, which `.env` never does for it. On Postgres it deletes nothing: it fills a new database (`RUN-4`), and otherwise does nothing and says so.
- `RUN-4` A new database is filled with the sample data. An existing one is never refilled, even if everything in it has been deleted. This goes for Supabase's too, so the shared data is reset in Supabase's dashboard: delete Accountable's tables there, then start the shared app.
- `RUN-5` The sample has about 25 organizations in at least six industries, 50 contacts, 70 deals and 120 activities. Its dates are counted from the day it's loaded.
- `RUN-6` It includes deals won in each of the last 12 months, some won and some lost in the last 30 days, at least three late deals, and follow-ups that are overdue, due today and due soon. Lost deals have a history that shows how far they got.
- `RUN-7` The commands are the same on Mac, Linux and Windows.

## The shared app

- `RUN-8` **Settings:** there are three, in a `.env` file that git ignores: `DATABASE_URL`, which is the session pooler's connection string from Supabase, `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY`. Only the shared app reads them, and it stops with a message that names any that are missing.
- `RUN-9` **On this computer:** `npm start` builds the frontend and starts Accountable the way Render does, against Supabase, at `http://localhost:5300`. It needs the internet. Sign in as a person added in Supabase (`AUTH-8`).
- `RUN-10` Each start brings the database's tables up to date before it answers (`DATA-10`), so `npm start` changes the Supabase database.
- `RUN-11` **On Render:** `render.yaml` describes one web service on the free plan. It builds the frontend, installs the backend and starts FastAPI, which serves both at the service's `onrender.com` address. The file holds no secrets: Render asks for the three settings when the Blueprint is first set up.
- `RUN-12` `render.yaml` also sets the Python version, the region and `TZ`. The region is the one nearest the Supabase project, because every query crosses between the two, and it can't be changed later. `TZ` is the team's time zone (`ALL-5`), because Render's clock is on UTC.
- `RUN-13` Render deploys each push to `main` once its CI run has passed. CI needs no secrets (`TEST-6`).
- `RUN-14` On the free plan the app goes to sleep after 15 minutes without a visit, and the next visit waits about a minute for it to wake. Render keeps nothing on its disk, so all the data is in Supabase.
