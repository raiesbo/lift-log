# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Lift Log is a **client-first, offline-first Progressive Web App**. Most work is in `client/`: a mobile-first,
installable PWA where all data is stored locally on-device and the app functions with no server at all.

The `server/` backend syncs a signed-in user's log across their devices, per record. It is additive — no
account, no reachable server, and the app behaves exactly as it did before, sending nothing at all. Every device
keeps the whole log.

This is a personal, intentionally-overengineered learning project (see README.md). No AI is used in the app itself.

## Code style

Do not add comments unless they explain something fundamental about the code or the app — a non-obvious
invariant, a deliberate trade-off, or a decision whose reasoning isn't recoverable from the code itself.
Skip comments that restate what the code already says, narrate a change, or label obvious sections. Prefer
clearer names and smaller functions over explanatory comments.

## Working in this repo

- Client work → see `client/CLAUDE.md`
- Server work → see `server/CLAUDE.md`

`client/` and `server/` are independent projects with their own toolchains — day-to-day development commands live
in each directory's CLAUDE.md. They share only one contract: `POST /v1/sync`, whose entries (`SyncEntry` in
`client/src/lib/sync.ts`) carry an envelope the server reads — `kind`, `id`, `updatedAt`, `deleted` — and a `data`
payload it treats as opaque — plus `POST /v1/auth/google`, which trades a Google ID token for the app's own session
token and answers **403 for any account not on the server's allowlist**. There is no sign-up: only accounts you add
to that allowlist in Google Cloud can sync, and everyone else uses the app locally. See "Sync" in `client/CLAUDE.md`
and `server/CLAUDE.md`. The conflict rule — newest `updatedAt` wins, a tie keeps what is stored — is shared by both
sides, and the client's echo handling depends on it: change it in both or neither.

The server runs on Cloud Run with Firestore, built to stay inside the free tiers.

The root `docker-compose.yml` runs the whole stack — the Firestore emulator, the API and the client:

```bash
GOOGLE_CLIENT_ID=<id> docker compose up --build   # client on :8080, API on :4001
make -C server allow email=you@example.com        # the emulator's allowlist starts empty
VITE_API_URL= docker compose up --build client    # just the client, offline-only
```

`GOOGLE_CLIENT_ID` feeds both the server and the client's `VITE_GOOGLE_CLIENT_ID`. `VITE_API_URL` and
`VITE_GOOGLE_CLIENT_ID` are **build args** for the client image, not runtime settings — the
client is a static bundle, so both are baked in at build time. Sync needs both; with either empty the build has no
account UI at all, which is why the offline-only form above overrides the URL rather than just omitting the other
services.
