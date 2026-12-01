# Lift Log — client

The app itself: a mobile-first, installable PWA that works fully offline. Every workout, set, routine and setting
lives in IndexedDB on the device, so the app needs no server to work.

## Getting started

Requires [Bun](https://bun.sh) (the version CI uses is pinned in `.bun-version`).

```bash
bun install
bun run dev        # http://localhost:5173
```

`bun run dev` serves the app without a service worker. To try installing it or using it offline, run a production
build instead:

```bash
bun run build && bun run preview
```

## Scripts

| Command                         | What it does                                                 |
| ------------------------------- | ------------------------------------------------------------ |
| `bun run dev`                   | Dev server with hot reload                                   |
| `bun run build`                 | Type-check (`tsc -b`), then production build                 |
| `bun run preview`               | Serve the production build locally                           |
| `bun run lint`                  | ESLint                                                       |
| `bun run typecheck`             | Type-check without building                                  |
| `bun run test`                  | Unit tests (Vitest)                                          |
| `bun run check:pwa`             | Check that `dist/` is a valid PWA build (run after `build`) |
| `bun run generate-brand-assets` | Regenerate every icon and favicon from `scripts/brand.ts`    |

## Backup sync

Sync only appears when the build is given an API URL and the Google OAuth web client ID that sign-in runs under:

```bash
VITE_API_URL=http://localhost:4001 VITE_GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com bun run build
```

With either unset, you get the offline-only app with no account UI at all. Both are fixed at build time because the
client is a static bundle. Signing in works only for Google accounts on the server's allowlist; there is no sign-up. The API lives in [`../server`](../server).

## Layout

```
src/
├── pages/        one component per route
├── components/   shared UI
├── store/        Zustand stores, which read and write through to Dexie
├── db.ts         Dexie (IndexedDB) schema: the on-device source of truth
├── lib/          logic with no UI (records, trends, units, backup format…), mostly unit-tested
├── lib/i18n/     English and Spanish message catalogs
├── data/         seeded exercise catalog and routine templates
└── index.css     global styles and the design tokens
```

[`DESIGN.md`](DESIGN.md) documents the design system, and [`CLAUDE.md`](CLAUDE.md) goes deeper into the data model,
the PWA setup and the conventions the codebase follows.
