# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

This Go/Postgres backend is **paused**. The project has pivoted to a client-first, offline-first PWA (see
`../client/CLAUDE.md`) where all data lives locally on-device. This code is kept as reference and a likely starting
point for a future sync backend, but no client currently integrates with these endpoints — don't assume otherwise.

## Commands

```bash
go build ./...              # build
go vet ./...                # static checks
go test ./...                # run all tests
go test ./config/ -run TestCreateToken_ReturnsNonEmptyString   # run a single test
go run ./cmd/api             # run the API (listens on :4001 by default)
go run ./cmd/api -Port=4002 -Environment=production   # override flags
```

Database migrations (via [golang-migrate](https://github.com/golang-migrate/migrate), Postgres on `localhost` with
user/pass `postgres`/`postgres`, db `postgres`):

```bash
make migrate                 # apply migrations
make migrate-drop             # roll back migrations
make create_migration         # scaffold a new migration pair (edit the name in the Makefile target first)
```

## Architecture

Uses **only the standard library `net/http`** (Go 1.22+ routing patterns, e.g. `"POST /v1/users"`) — no web
framework. Layering follows a simple hexagonal/clean-architecture split:

- `internal/domain` — plain structs (`User`, `Exercise`, `ExerciseType`, `Set`, `Workout`) with no persistence or
  transport concerns.
- `internal/usecases` — one service per aggregate (`UsersService`, `ExercisesService`). Each service defines its own
  narrow repository interface (`UserRepository`, `ExercisesRepository`) that persistence implementations satisfy —
  this is where input validation lives (e.g. rejecting empty names, non-positive IDs).
- `internal/infrastructure/persistence` — Postgres implementations of the repository interfaces, using
  `database/sql` + `lib/pq` directly (no ORM). `GetAllExercises` shows the pattern for flattening a joined
  exercise/exercise_type/set result set into nested domain objects.
- `internal/infrastructure` — wires everything together:
  - `Application` (`application.go`) holds `Config` plus the usecase services and is the receiver for all HTTP
    handlers.
  - `router.go` declares all routes in one place using the stdlib `ServeMux`.
  - `handlers.go` contains every HTTP handler as a method on `Application`; each handler decodes its own request
    body, calls the relevant usecase service, and marshals the response by hand (no shared middleware/response
    helpers exist yet).
- `cmd/api/main.go` — composition root: parses flags into `Config`, constructs repos → services → `Application`, and
  starts `http.ListenAndServe`.
- `config/` (top-level, `github.com/raiesbo/lift-log/config`) — cross-cutting auth helpers independent of the
  `internal` layers: `bcrypt.go` (password hashing) and `jwt.go` (token creation/validation/claim extraction, HS256
  with a hardcoded `tmpKey` — replace before any real deployment).

New endpoints follow the existing chain: add/extend a domain struct → add the method to the relevant usecase
repository interface and service → implement it in the matching `persistence` repo → add a handler in
`infrastructure/handlers.go` → register the route in `infrastructure/router.go`.

Migrations live in `server/migrations` as numbered up/down pairs (`000001_...`, `000002_...`, ...).
