# Lift Log

[![CI](https://github.com/raiesbo/lift-log/actions/workflows/ci.yml/badge.svg)](https://github.com/raiesbo/lift-log/actions/workflows/ci.yml)

LL, or Lift Log, is a simple app to track your lifts.

After years of training without any kind of tracking system or progression logging, I decided, as a software
engineer, to build my own. Since I am solving a problem for myself, the system is intentionally overengineered,
applying certain architectures and patterns purely for learning purposes.

Lift Log is a mobile-first Progressive Web App: installable on any mobile device and fully usable offline. All data
is stored locally on-device — there is no server dependency for the app to work.

An **optional** backend handles backup and restore across devices. Creating an account lets you push a copy of your
log to the server and pull it back down on another device; without one, nothing changes. The device stays the
source of truth, and the app never needs the network to work.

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
- Postgres

The server stores each account's log as a whole-database snapshot — the same JSON the client exports to a backup
file — rather than as individual workouts and sets. It never interprets the contents. The five most recent
snapshots per account are kept, so an accidental overwrite from a stale device can be undone.

### Infrastructure
- Docker / Docker Compose

Run the whole stack — Postgres, migrations, the API and the PWA behind nginx — from the repo root:

```bash
docker compose up --build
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
(cd server && make run)                     # needs Postgres and `make migrate` first
```

The client talks to the API only when `VITE_API_URL` and `VITE_GOOGLE_CLIENT_ID` are both set at build time; with
either unset, `bun run dev` gives you the offline-only app with no account UI.

More detail in [`client/README.md`](client/README.md) and [`server/README.md`](server/README.md).

## License

[MIT](LICENSE)
