# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Scaffolded with Vite's React + TypeScript template (via bun) and cleaned of template boilerplate. Routing, a
placeholder home page, and the PWA setup (installable + offline) are in place; state management (Zustand) and
local persistence (Dexie) are not wired up yet.

## Stack

- **Vite + React + TypeScript**, package manager is **bun** (use `bun install` / `bun add`, not npm/yarn).
- **vite-plugin-pwa** (`generateSW` strategy) makes the production build installable and fully offline — see the
  PWA section below.
- **react-router** (v8, unified `react-router` package — no separate `react-router-dom`) for client-side routing,
  via `createBrowserRouter` in `src/router.tsx`. Chosen over TanStack Router to keep routing low-ceremony (no route
  tree codegen) since nothing else in the stack needs its typed-search-params/loader machinery.
- **Zustand** for application state, with a persistence layer that syncs store state to/from Dexie. (Not yet added.)
- **Dexie.js** (IndexedDB wrapper) as the durable, on-device source of truth for domain data — exercises, sets,
  workouts, etc. Chosen over plain localStorage/localForage because the data is structured/relational. Define
  Dexie table schemas with typed entity interfaces (Dexie's TypeScript support) so domain types stay in sync with
  what's actually persisted. (Not yet added.)
- **Mobile-first, responsive** design — build layouts for small screens first, then progressively enhance for
  larger viewports.

## Structure

- `src/router.tsx` — route table (`createBrowserRouter`). Add new routes here.
- `src/pages/` — one component per route (e.g. `Home.tsx`), each with its own co-located CSS file.
- `src/App.tsx` — thin shell that just renders `<RouterProvider router={router} />`.
- `src/index.css` — global reset and theme tokens (light/dark via `prefers-color-scheme`) shared by all pages.

## PWA

- Configured via the `VitePWA` plugin in `vite.config.ts` (`registerType: 'autoUpdate'`, `generateSW` strategy —
  precaches the whole build output, so the app works offline with zero extra config as new routes/assets are added).
- The service worker is registered manually in `src/main.tsx` via `registerSW()` from `virtual:pwa-register`
  (`injectRegister: false` in the plugin config, so there's exactly one registration path — don't re-enable
  `injectRegister` without removing the manual call, or it'll register twice).
- Icons are generated, not hand-drawn: `public/logo.svg` is the single source image; run
  `bun run generate-pwa-assets` (wraps `pwa-assets-generator`, config in `pwa-assets.config.ts`) after changing the
  logo to regenerate `favicon.ico` and the `pwa-*`/`maskable-icon-*`/`apple-touch-icon-*` PNGs in `public/`. Don't
  hand-edit the generated PNGs/ico directly — edit `logo.svg` and regenerate.
- `devOptions.enabled: true` makes the service worker active in `bun run dev` too, so offline behavior can be
  checked without a full build. `dev-dist/` (the dev-mode SW output) is gitignored.
- Manifest fields (name, theme/background color, icons) live inline in the `VitePWA({ manifest: {...} })` call in
  `vite.config.ts` — update them there, not in a separate manifest file.

## Docker

- `Dockerfile` is a two-stage build: `oven/bun:1-alpine` installs deps (`bun install --frozen-lockfile`) and runs
  `bun run build`, then the static `dist/` output is copied into an `nginx:alpine` runtime stage — the runtime
  image ships no Node/Bun toolchain, just nginx + the built assets.
- `nginx.conf` matters for PWA correctness, not just routing: `/assets/*` (Vite's fingerprinted files) get
  far-future immutable caching, but everything else — `index.html`, `sw.js`, `manifest.webmanifest` — is served
  `Cache-Control: no-cache`. Those three gate service-worker updates; caching them long-term would strand clients
  on a stale build. `location /` also does `try_files ... /index.html` for react-router's client-side routes.
- Built and run from the repo root via `docker-compose.yml` (`docker compose up --build client`), not from
  `client/` directly — the compose file's `build.context` is `./client`.

## Architecture direction

- All data lives on-device (IndexedDB via Dexie); the app must function with zero network connectivity. Don't
  assume a network round-trip will ever succeed.
- Zustand stores are a reactive cache over Dexie, not an independent source of truth: read initial state from
  Dexie, write through to Dexie on every mutation, and avoid holding state in a store that isn't also persisted.
- Keep offline-first/installable PWA properties in mind for every feature — service worker caching strategy and
  manifest correctness matter as much as the UI.
- A backend/server sync layer is intentionally out of scope for now (see `../server/CLAUDE.md`) — don't add network
  calls or assume a server exists.

## Commands

```bash
bun install                  # install dependencies
bun run dev                  # local dev server (PWA/service worker active too)
bun run build                # type-check (tsc -b) + production build (emits sw.js, manifest.webmanifest)
bun run preview              # preview the production build
bun run lint                 # eslint .
bun run generate-pwa-assets  # regenerate icons/favicon from public/logo.svg
bun test                     # tests (once a test runner is chosen)
```
