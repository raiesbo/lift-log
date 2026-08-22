# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Scaffolded with Vite's React + TypeScript template (via bun) and cleaned of template boilerplate. Routing and a
placeholder home page are in place; state management (Zustand) and local persistence (Dexie) are not wired up yet.

## Stack

- **Vite + React + TypeScript**, package manager is **bun** (use `bun install` / `bun add`, not npm/yarn). Add
  `vite-plugin-pwa` before shipping — the app must be installable and work fully offline (not yet configured).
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
bun install      # install dependencies
bun run dev      # local dev server
bun run build    # type-check (tsc -b) + production build
bun run preview  # preview the production build
bun run lint     # eslint .
bun test         # tests (once a test runner is chosen)
```
