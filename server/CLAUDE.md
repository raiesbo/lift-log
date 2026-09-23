# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Active. This Go/Postgres backend gives the offline-first client an **optional** remote copy of its database, so a
log can be restored onto a different device. It is not a source of truth and nothing in the client depends on it
being reachable — see `../client/CLAUDE.md`.

The exercise/set/workout schema this directory used to carry was written before the client existed and never
matched it (an `exercises` join entity, `SERIAL` ids, no `reps`, no workout `date`, no routines). It was deleted
rather than adapted. Don't reintroduce domain tables for workout data: the server stores snapshots, not records.

## The sync model, and what follows from it

**A snapshot is the client's whole database as one JSON document.** The wire format *is* `client/src/lib/backup.ts`
— the same document the Settings drawer exports to a file. The client gains no serialization code and the server
gains no knowledge of workouts.

Consequences that are easy to get wrong:

- **Validation here is deliberately shallow.** `BackupsService.Store` checks the envelope only: valid JSON,
  `format == "lift-log-backup"`, a sane integer `version`, and a size cap. It does **not** check workouts, sets or
  routines. That validation already exists in the client's `parseBackup`, which runs on download *before* anything
  touches Dexie. Duplicating it here would couple the server to every future client schema change and give the two
  places to disagree.
- **The version range is a sanity check, not a compatibility gate** (`maxFormatVersion = 99`). A client shipping a
  new backup format must not require a server deploy. Refusing a snapshot for being *too new* is the downloading
  client's job.
- **Last write wins, so history is the safety net.** Each upload inserts a row and prunes the user's history to
  `usecases.MaxRetained` (5) in the same transaction. Without it, one upload from a stale device would be an
  unrecoverable loss. `GET /v1/backups` lists them and `GET /v1/backups/{id}` fetches an older one.
- **`payload` is JSONB, so bytes are not preserved** — Postgres reorders keys and normalizes whitespace. That's
  fine because the client only ever `JSON.parse`s it, but don't write a test asserting the bytes round-trip.

## Architecture

Uses **only the standard library `net/http`** (Go 1.22+ routing patterns, e.g. `"POST /v1/auth/login"`) — no web
framework. Hexagonal/clean-architecture split:

- `internal/domain` — plain structs (`User`, `Backup`) with no persistence or transport concerns. `User.PasswordHash`
  is tagged `json:"-"`; the old code serialized the hash into API responses.
- `internal/usecases` — one service per aggregate (`UsersService`, `BackupsService`), each defining its own narrow
  repository interface. Input validation lives here. `errors.go` holds the sentinels (`ErrNotFound`, `ErrEmailTaken`,
  `ErrInvalidCredentials`, `ValidationError`) that the transport layer maps onto status codes — a service never
  knows an HTTP code.
- `internal/infrastructure/persistence` — Postgres implementations using `database/sql` + `lib/pq`, no ORM. Repos
  take an injected `*sql.DB`; they do not open their own. Postgres error codes are translated at this boundary
  (`23505` → `ErrEmailTaken`, `22P02` invalid-UUID → `ErrNotFound`, so a malformed id is a miss, not a 500).
- `internal/infrastructure` — wiring and transport:
  - `application.go` — `Application` holds config, the DB handle, the token service and the usecase services, and is
    the receiver for every handler.
  - `router.go` — all routes in one `ServeMux`, wrapped `recoverPanic(logRequest(cors(mux)))`.
  - `middleware.go` — `requireAuth` (puts the user id on the request context), `cors`, `logRequest`, `recoverPanic`.
  - `response.go` — `writeJSON` / `writeError` / `writeServiceError` / `readJSON`. **Every handler responds through
    these.** Handlers used to `panic(err)` on bad input; that pattern is gone and must not return.
  - `handlers.go` — one method per endpoint on `*Application`.
- `cmd/api/main.go` — composition root: config → `*sql.DB` (opened once, pinged, pool-tuned) → repos → services →
  `Application` → an `http.Server` with timeouts and graceful shutdown.
- `config/` (top-level, `github.com/raiesbo/lift-log/config`) — auth helpers independent of `internal`: `bcrypt.go`
  and `jwt.go`'s `TokenService`.

New endpoints follow the chain: domain struct → repository interface + service method in `usecases` → implementation
in `persistence` → handler in `handlers.go` → route in `router.go`.

## Auth

Email + password, HS256 JWT. **The signing secret comes from `JWT_SECRET`** — `config.NewTokenService(secret)`, not
a package global. A token's only claim about the user is `sub` (their UUID); the email is deliberately absent
because it is mutable and identifying, and a handler that needs it can load the user.

`TokenTTL` is **30 days**. This is an installed PWA that is suspended and resumed rather than opened fresh, and an
expired token only pauses backup — the app keeps working offline. A short expiry buys friction, not safety, at this
scale. There are no refresh tokens.

Passwords are 10 characters minimum and **72 bytes maximum** — bcrypt refuses anything longer, and unguarded that
reached `HashPassword` and came back as an unexplained 500 for exactly the passphrase a password manager generates.

`Authenticate` returns `ErrInvalidCredentials` for both an unknown address and a wrong password, so the login
endpoint can't be used to discover which addresses have accounts. `TestLoginGivesNothingAwayAboutUnknownAccounts`
asserts the two responses are byte-identical, and an unknown address still pays for a bcrypt compare against a
dummy hash, so the timing doesn't give it away either.

`requireAuth` loads the user as well as checking the signature: a token outlives a deleted account, and without
the lookup its next upload hit the foreign key and came back as a 500 instead of the 401 the client signs out on.

Register and login share a **per-IP token bucket** (`ratelimit.go`: 10 attempts, then one per 6s), in memory. It
keys on `RemoteAddr`, so **behind a reverse proxy every client shares one bucket** — trusting `X-Forwarded-For`
needs to know which proxy to trust, and that is a deployment decision not yet made.

## Configuration

Environment first, flags override. `PORT`, `ENV`, `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS` (see `.env.example`).

**`ENV` defaults to `production`, and that direction is deliberate.** `DATABASE_URL`, `JWT_SECRET` and
`CORS_ORIGINS` fall back to development defaults *only* when `ENV` is exactly `development`; anywhere else a missing
value is a startup failure. The fallback secret is committed to this repository, so the permissive mode has to be
asked for — a default of `development` would hand it to any deployment that merely forgot to set `ENV`, and anyone
could then mint a valid 30-day token for any user id. `make run` and `docker-compose.yml` both set it explicitly.
`config_test.go` covers this in both directions.

A malformed `PORT` is a startup error rather than a silent fall back to 4001: binding a different port than the
operator asked for, and saying nothing, is worse than not starting.

CORS is not optional here. The client is served from a different origin in every environment, and — this is the
part that bites — **`Access-Control-Allow-Headers` must name every non-simple header the client sends**, currently
`X-Device-Label` alongside `Authorization` and `Content-Type`. Miss one and the browser drops the request before it
is sent, which `lib/api.ts` reports as "couldn't reach the server", pointing the user at their own network. curl
never reproduces it unless you hand-write the preflight, so
`TestCORSPreflightAllowsEveryHeaderTheClientSends` is the guard.

## Commands

```bash
make build                   # go build ./...
make vet                     # go vet ./...
make test                    # go test ./...
make run                     # run the API (listens on :4001 by default)
go run ./cmd/api -Port=4002 -Environment=production
go test ./config/ -run TestCreate_SubjectIsTheUserId   # a single test
```

Migrations (via [golang-migrate](https://github.com/golang-migrate/migrate)) read `DATABASE_URL`, defaulting to
local Postgres:

```bash
make migrate                            # apply
make migrate-drop                       # roll back
make create_migration name=add_thing    # scaffold a pair
```

The whole stack — Postgres, migrations, API, client — comes up from the repo root with `docker compose up --build`.

## Testing

- `internal/infrastructure/handlers_test.go` — `httptest` against the real router with in-memory fakes satisfying
  the narrow repository interfaces. Covers the auth round-trip, that every protected route 401s without a token,
  that one user cannot read another's snapshot, envelope rejection, the size cap, and the CORS allowlist.
- `internal/infrastructure/persistence/*_test.go` — **skipped unless `TEST_DATABASE_URL` points at a migrated
  database.** The retention prune is SQL, so a fake repo cannot exercise it; this is the only place it is covered.
  CI sets the variable, a bare `go test ./...` skips them.
- `config/jwt_test.go` — token creation and rejection (tampered, expired, wrong key, `alg: none`, no subject).

`.github/workflows/server.yml` is a **separate workflow** from `ci.yml`, whose `paths-ignore` excludes `server/**` —
a server job added to that file would never run.
