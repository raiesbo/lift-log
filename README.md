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
is stored locally on the device, and the app doesn't depend on a server to work.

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

- **Log a set** (exercise, weight and reps) against the calendar day you lifted it. Mistyped it? Tap the
  number and fix it in place. Forgot to log yesterday? Open that day from the calendar and enter it.
- **Pick from a catalog of exercises**, each with a schematic drawing so near-identical names are
  distinguishable at a glance, plus a reference library grouped by muscle. You can also add your own.
- **Plan a day from a routine**: a reusable, ordered list of exercises, each able to prescribe its sets, with
  reps and a weight per set so 12/10/8 is as easy to write as 3×5. Assign one to a date and it becomes that
  day's checklist, counting off the sets you log against it and prefilling the log form from the next set, so a
  planned set is one tap.
- **Look back** with a calendar heatmap, per-day detail you can still edit, and trend charts of your best set per day
  with an estimated one-rep max. A set that beats everything before it is marked as a personal record.
- **Rest between sets** with a timer that starts when you log, and keeps the screen awake while it runs.
- **Track bodyweight** as a dated log, so bodyweight exercises count at what you weighed that day.
- **Train in kg or lb.** The unit is a display setting, not a migration. The log is stored once and read in whichever unit
  you pick, so switching back and forth costs nothing.
- **Own your data.** Export the whole log to a backup file, restore it, or wipe it, with no account involved.

## Architecture

Everything important happens on the phone. The whole log lives in the browser's IndexedDB, the service worker
serves the app without a network, and every feature works with nothing else running. Sync is an optional,
invite-only extra, drawn with dashed lines below. Without it the app behaves the same and sends nothing at all.

```mermaid
flowchart LR
  subgraph device["Phone (installed PWA, works offline)"]
    direction TB
    ui["React UI"]
    stores["Zustand stores"]
    dexie[("IndexedDB via Dexie<br/>workouts, sets, routines,<br/>custom exercises, outbox")]
    local[("localStorage<br/>bodyweight, unit, favorites,<br/>session token")]
    sw["Service worker<br/>precached bundle"]
    sw --> ui --> stores
    stores --> dexie
    stores --> local
  end

  subgraph pages["Cloudflare Pages"]
    bundle["Static bundle<br/>+ CSP and security headers"]
  end

  subgraph google["Google"]
    gis["Sign in with Google"]
  end

  subgraph gcp["Google Cloud (optional sync, invite only)"]
    direction TB
    api["Go API on Cloud Run<br/>scales to zero, max 1 instance"]
    firestore[("Firestore<br/>allowedUsers, identities,<br/>users, users/{id}/entries")]
    secret["Secret Manager<br/>session signing key"]
    secret -.-> api
    api --> firestore
  end

  bundle -- "install and updates" --> sw
  ui -. "ID token, at sign-in only" .- gis
  stores -. "POST /v1/auth/google<br/>POST /v1/sync" .-> api
```

- **Hosting** is static: Cloudflare Pages serves the bundle, which the service worker precaches on first visit.
  The API address and Google client id are baked in at build time; a build without them has no account UI.
- **The API** is a single Go binary on Cloud Run with Firestore behind it, sized to stay inside the free tiers.
  It never reads what is inside a record, only the envelope that says which record it is and when it changed.
- **Access** is an allowlist in Firestore. There is no sign-up: a Google account that is not on the list gets a
  403 and leaves no trace.

### How sync works

Every write to the log also queues the record's key in an outbox, in the same IndexedDB transaction, so no change
can be made without being recorded. A sync sends the outbox and pulls everything newer than the device's cursor,
in one request.

```mermaid
sequenceDiagram
  autonumber
  participant D as Device
  participant G as Google
  participant A as Go API (Cloud Run)
  participant F as Firestore

  Note over D,F: Sign-in, once per device
  D->>G: Sign in with Google
  G-->>D: ID token (lives one hour)
  D->>A: POST /v1/auth/google
  A->>A: Verify signature, audience, issuer, verified email
  A->>F: Is this email on the allowlist?
  alt not on the allowlist
    A-->>D: 403, nothing is stored
  else allowed
    A->>F: Find or create the account
    A-->>D: The app's own 30-day session token
  end

  Note over D,F: Sync, on launch, 5 s after a change, on returning to the app, on reconnecting
  loop until the outbox is empty and the server has no more
    D->>A: POST /v1/sync with the cursor and up to 200 changes
    A->>F: Account still exists and still allowed?
    A->>F: In one transaction, keep the newest updatedAt per record and number each write
    A->>F: Read up to 500 entries numbered after the cursor
    A-->>D: New cursor, changes, more, and the winner of any push it refused
    D->>D: Clear the outbox rows the server now holds
  end
  D->>D: Apply everything pulled in one transaction, then save the cursor
```

The cursor is a per-account sequence number the server assigns, never a device clock, so a write that commits late
cannot be skipped. Conflicts resolve the same way on every side: the newest change wins, and a tie keeps what is
already stored, so all devices converge on one copy. Deletions are kept as records too, so a device that was
offline for a week still hears about them.

## Tech Stack

### Client
- React (Vite) + TypeScript, package-managed with bun
- react-router (client-side routing)
- vite-plugin-pwa (installable, offline-capable PWA with a manifest and service worker)
- Zustand (application state)
- Dexie.js (IndexedDB wrapper, the on-device source of truth for workouts, sets and routines)

### Server
- Go
- Go's native HTTP library (no framework)
- Firestore, on Cloud Run
- Sign in with Google, invite-only

The server keeps a signed-in lifter's devices in sync, one record at a time: the newest change wins, and deletions
are kept so every device hears of them. It never reads what is inside a record. There is no sign-up. Only Google
accounts on an allowlist you keep in Firestore can sync; everyone else uses the app on their own device.

### Infrastructure
- Cloudflare Pages (the PWA)
- Google Cloud Run (the API) and Firestore, with the signing key in Secret Manager
- GitHub Actions (CI for both halves; the server tests run against the Firestore emulator)
- Docker / Docker Compose (the whole stack locally)

To run the whole stack (the Firestore emulator, the API and the PWA behind nginx) from the repo root:

```bash
GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com docker compose up --build
make -C server allow email=you@example.com   # let yourself in; the emulator starts empty
```

The client is served at http://localhost:8080 and the API at http://localhost:4001.

For the offline-only app, with no account UI at all, build the client with an empty API URL:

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
