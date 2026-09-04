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

As this project is mainly focused on learning, there is no AI involved, except for occasional back-and-forth
discussions to explore the best ways to implement certain features and tradeoffs.

## Tech Stack

### Client
- React (Vite) + TypeScript, package-managed with bun
- react-router (client-side routing)
- vite-plugin-pwa (installable, offline-capable PWA — manifest + service worker)
- Zustand (application state)
- Dexie.js (IndexedDB wrapper — on-device source of truth for exercises, sets, workouts)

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
