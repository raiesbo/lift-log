# Lift Log

[![CI](https://github.com/raiesbo/lift-log/actions/workflows/ci.yml/badge.svg)](https://github.com/raiesbo/lift-log/actions/workflows/ci.yml)

<p align="center">
  <img src="docs/media/hero.png" alt="Lift Log on three phones: today's log with a weight and reps ready to add, the history calendar, and a progress chart." width="100%">
</p>

LL, or Lift Log, is a simple app to track your lifts.

After years of training without any kind of tracking system or progression logging, I decided, as a software
engineer, to build my own. Since I am solving a problem for myself, the system is intentionally overengineered,
applying certain architectures and patterns purely for learning purposes.

Lift Log is a mobile-first Progressive Web App: installable on any mobile device and fully usable offline. All data
is stored locally on-device — there is no server dependency for the app to work.

An **optional**, invite-only backend keeps your devices in sync. Sign in with Google on each device and every set,
routine and weigh-in follows you, record by record. Without an account nothing changes, and nothing leaves your
phone. Every device keeps the whole log, and the app never needs the network to work.

## See it in action

<p align="center">
  <img src="docs/media/demo.gif" alt="Logging a heavier incline dumbbell press set: it lands as a personal record, the rest timer starts, then the history calendar, record board and progress chart." width="320">
</p>

<p align="center">
  <img src="docs/media/screens.png" alt="Four screens: today's plan as a checklist, the record board, the monthly training calendar, and the exercise library with its drawings." width="100%">
</p>

<p align="center">
  <img src="docs/media/themes.png" alt="The log screen in light and in dark theme, side by side." width="100%">
</p>

## What it does

- **Log a set** — exercise, weight and reps — against the calendar day you lifted it. Mistyped it? Tap the
  number and fix it in place. Forgot to log yesterday? Open that day from the calendar and enter it.
- **Pick from a catalog of exercises**, each with a schematic drawing so near-identical names are
  distinguishable at a glance, plus a reference library grouped by muscle — or add your own.
- **Plan a day from a routine** — a reusable, ordered list of exercises, each able to prescribe its sets, with
  reps and a weight per set so 12/10/8 is as easy to write as 3×5. Assign one to a date and it becomes that
  day's checklist, counting off the sets you log against it and prefilling the log form from the next set, so a
  planned set is one tap.
- **Look back** — a calendar heatmap, per-day detail you can still edit, and trend charts of your best set per day
  with an estimated one-rep max. A set that beats everything before it is marked as a personal record.
- **Rest between sets** with a timer that starts when you log, and keeps the screen awake while it runs.
- **Track bodyweight** as a dated log, so bodyweight exercises count at what you weighed that day.
- **Train in kg or lb** — a display setting, not a migration. The log is stored once and read in whichever unit
  you pick, so switching back and forth costs nothing.
- **Own your data** — export the whole log to a backup file, restore it, or wipe it, with no account involved.

## Tech Stack

### Client
- React (Vite) + TypeScript, package-managed with bun
- react-router (client-side routing)
- vite-plugin-pwa (installable, offline-capable PWA — manifest + service worker)
- Zustand (application state)
- Dexie.js (IndexedDB wrapper — on-device source of truth for workouts, sets and routines)

### Server
- Go
- Go's native HTTP library (no framework)
- Firestore, on Cloud Run
- Sign in with Google, invite-only

The server keeps a signed-in lifter's devices in sync, one record at a time: the newest change wins, and deletions
are kept so every device hears of them. It never reads what is inside a record. There is no sign-up — only Google
accounts on an allowlist you keep in Firestore can sync; everyone else uses the app on their own device.

### Infrastructure
- Docker / Docker Compose

Run the whole stack — the Firestore emulator, the API and the PWA behind nginx — from the repo root:

```bash
GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com docker compose up --build
make -C server allow email=you@example.com   # let yourself in; the emulator starts empty
```

The client is served at http://localhost:8080 and the API at http://localhost:4001.

For the offline-only app — no account UI at all — build the client with an empty API URL:

```bash
VITE_API_URL= docker compose up --build client
```

## Development

`client/` and `server/` are independent projects with their own toolchains.

```bash
(cd client && bun install && bun run dev)   # http://localhost:5173, no service worker
(cd server && make emulator)                # then, elsewhere: GOOGLE_CLIENT_ID=… make -C server run
```

The client talks to the API only when `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` are both set at build time; with
either unset, `bun run dev` gives you the offline-only app with no account UI.

More detail in [`client/README.md`](client/README.md) and [`server/README.md`](server/README.md), which also
walks through deploying to Google Cloud.

## License

[MIT](LICENSE)
