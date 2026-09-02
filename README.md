# Lift Log

[![CI](https://github.com/raiesbo/lift-log/actions/workflows/ci.yml/badge.svg)](https://github.com/raiesbo/lift-log/actions/workflows/ci.yml)

LL, or Lift Log, is a simple app to track your lifts.

After years of training without any kind of tracking system or progression logging, I decided, as a software
engineer, to build my own. Since I am solving a problem for myself, the system is intentionally overengineered,
applying certain architectures and patterns purely for learning purposes.

Lift Log is a mobile-first Progressive Web App: installable on any mobile device and fully usable offline. All data
is stored locally on-device — there is no server dependency for the app to work. A backend is planned for the
future (for syncing/backup across devices), but for now the client stands on its own.

As this project is mainly focused on learning, there is no AI involved, except for occasional back-and-forth
discussions to explore the best ways to implement certain features and tradeoffs.

## Tech Stack

### Client
- React (Vite) + TypeScript, package-managed with bun
- react-router (client-side routing)
- vite-plugin-pwa (installable, offline-capable PWA — manifest + service worker)
- Zustand (application state)
- Dexie.js (IndexedDB wrapper — on-device source of truth for exercises, sets, workouts)

### Server (paused / future work)
- Go
- Go's native HTTP library
- Postgres

The existing server code under `server/` remains in the repo as reference. It's on hold while the client becomes
offline-first and local-storage driven, and will be revisited once there's a concrete design for how the client
syncs with a backend.

### Infrastructure
- Docker
- Kubernetes

Run the client in a production-like container from the repo root with:

```bash
docker compose up --build client
```

This serves the built PWA via nginx at http://localhost:8080.
