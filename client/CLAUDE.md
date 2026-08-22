# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Not yet scaffolded — `client/` is currently empty. This file documents the stack and conventions decided for the
build, so implementation stays consistent from the first commit. Update the Commands section with real scripts as
soon as the project is scaffolded.

## Stack

- **Vite + React + TypeScript**, with `vite-plugin-pwa` for manifest + service worker generation — the app must be
  installable and work fully offline.
- **Zustand** for application state, with a persistence layer that syncs store state to/from Dexie.
- **Dexie.js** (IndexedDB wrapper) as the durable, on-device source of truth for domain data — exercises, sets,
  workouts, etc. Chosen over plain localStorage/localForage because the data is structured/relational. Define
  Dexie table schemas with typed entity interfaces (Dexie's TypeScript support) so domain types stay in sync with
  what's actually persisted.
- **Mobile-first, responsive** design — build layouts for small screens first, then progressively enhance for
  larger viewports.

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

Once scaffolded with the standard Vite React + TypeScript template, expect the usual Vite scripts:

```bash
npm run dev       # local dev server
npm run build     # type-check (tsc) + production build
npm run preview   # preview the production build
npm run lint       # lint (once configured)
npm run test        # tests (once a test runner is chosen)
```
