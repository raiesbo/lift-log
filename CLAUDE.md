# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project status

Lift Log is a **client-first, offline-first Progressive Web App**. Most work is in `client/`: a mobile-first,
installable PWA where all data is stored locally on-device and the app functions with no server at all.

The `server/` Go/Postgres backend is **active again**, with one job: holding an optional remote *copy* of a
client's database so a log can be restored onto a different device. It is additive — no account, no reachable
server, and the app behaves exactly as it did before. The device remains the source of truth.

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
in each directory's CLAUDE.md. They share only one contract: the backup JSON in `client/src/lib/backup.ts` is also
the sync wire format, and the server treats it as an opaque document.

The root `docker-compose.yml` runs the whole stack — Postgres, a one-shot migration, the API and the client:

```bash
docker compose up --build                      # client on :8080, API on :4001
VITE_API_URL= docker compose up --build client # just the client, offline-only
```

`VITE_API_URL` is a **build arg** for the client image, not a runtime setting — the client is a static bundle, so
the API URL is baked in at build time. Empty, the build has no account UI at all, which is why the offline-only
form above overrides it rather than just omitting the other services.
