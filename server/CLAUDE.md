# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this directory.

## Status

Active. This Go service syncs a signed-in lifter's log between their devices, one record at a time, on Cloud Run
and Firestore. It is not a source of truth and nothing in the client depends on it being reachable — every device
keeps the whole log (see `../client/CLAUDE.md`, "Sync"). **Access is invite-only**: there is no sign-up, and only
Google accounts on the allowlist can sync.

The design goal beside correctness is cost: as close to zero as the free tiers allow. Cloud Run scales to zero and
is capped at one instance; every Firestore read is counted (see "Cost").

## The sync model, and what follows from it

The client pushes changed records and pulls what is newer than its cursor in one call, `POST /v1/sync`. Each
record is an **entry**: an envelope the server reads — `kind`, `id`, `updatedAt`, `deleted` — and `data`, which it
never reads.

- **`data` is opaque, and stored as the client's JSON text** (`entryDoc.Data string`), not a Firestore map. A string
  round-trips exactly; a map would turn integers into floats and refuse arrays nested in arrays. Validation of what
  is inside belongs to the client, which checks every pulled entry before it touches Dexie — duplicating it here
  would couple the server to every client schema change.
- **The conflict rule is `usecases.Supersedes`: the newest `updatedAt` wins, and a tie keeps what is stored.** Ties
  are common by design — the client stamps records that predate change tracking `0` — and keeping the stored copy
  is what lets two devices with the same stamp-0 record converge. The client's echo handling depends on this rule;
  change it only together with `client/src/store/syncStore.ts`.
- **Stamps are clamped to the server clock plus five minutes.** A device whose clock runs years ahead would
  otherwise make its edits unbeatable for ever.
- **The cursor is a per-user sequence number, never a time.** `EntriesRepo.Apply` reads the user document's `seq`,
  writes each winning entry with the next number and updates the counter, all in one transaction. Every write to a
  user's entries therefore goes through one document, so Firestore serialises them: sequence order is commit order,
  and a pull can never see seq 12 while seq 11 is still to commit. A timestamp cursor has exactly that hole.
  `TestConcurrentAppliesGetDistinctGaplessSequenceNumbers` is the guard.
- **A refused push comes back as the stored winner** (`withWinners`). The page holds only what is newer than the
  device's cursor, so a winner the device pulled before — the usual case when its clock runs behind another
  device's — would otherwise never return, and the device would keep its losing edit for ever. It costs nothing:
  the transaction already read those documents. The cursor does not move for it.
- **Deletions are kept as entries** (`deleted: true`, no data), so a device that syncs months later still learns
  of them. They are never pruned: a pruned deletion is a record a stale device brings back.
- **A pull-only sync opens no write transaction.** Most syncs push nothing.
- **`changes` is always a list, never `null`** — the client refuses anything else.
- Limits: 200 changes per request (`MaxChangesPerRequest`, the client's push size, well inside one transaction),
  500 per pulled page (`PullPageSize`, with `more`), 64 KiB of data per entry, 4 MiB per request.

## Auth and access

`POST /v1/auth/google` takes the ID token from the client's Sign in with Google button and returns the app's own
30-day HS256 token. Not IAP, deliberately: IAP would demand Google's hour-long token on every request, and an
installed iPhone PWA cannot renew that silently, so background sync would stop an hour after each sign-in.

- **`GoogleTokenVerifier` checks what `idtoken` doesn't.** `idtoken.Validator` verifies the signature against
  Google's cached keys, the expiry and the audience (`GOOGLE_CLIENT_ID`, so a token minted for another app is
  refused) — **but not the issuer, and not `email_verified`**. `identityFrom` checks both; the allowlist is keyed on
  the email, so an unverified one is no identity at all. `google_test.go` pins each refusal.
- **The allowlist is the access control.** `allowedUsers/{email}` documents in Firestore; the document existing is
  the grant. Emails are normalised (`usecases.NormalizeEmail`) on both sides. Edit it in the Firestore console or
  with `cmd/allowlist`.
- **`SignIn` checks the allowlist before writing anything**, so an uninvited account leaves no trace.
- **`requireAuth` checks the token, then the account, then the allowlist — on every request.** Signature and expiry
  first, so a forged token costs no read. Checking the allowlist per request is what makes revoking someone a 403 on
  their next sync rather than when their token expires; the client signs out on it with "access removed".
- **Accounts are keyed by Google's `sub`, through `identities/{sub}` → `users/{random id}`.** The email can change
  and is followed on sign-in. The user id is random rather than the subject so a deleted account's tokens name an
  id that no longer exists: signing in again starts a new account, and an old device cannot read it with a cursor
  from the last one.
- **`UsersRepo.Delete` removes the user and identity first, in one transaction, then sweeps the entries.** From the
  first step every token is a 401 and `Apply` refuses to write (it requires the user document), so the sweep cannot
  race a device still syncing.
- `JWT_SECRET` must be at least 32 bytes outside development; a short HS256 secret can be brute-forced offline from
  any one token. A token's only claim is `sub`, the user id.
- `POST /v1/auth/google` keeps the per-IP token bucket (`ratelimit.go`). **It must not key on `RemoteAddr` behind a
  proxy:** on Cloud Run that is Google's front end, so every caller would share one bucket and ten junk requests a
  minute would lock everyone out of signing in. It keys on the X-Forwarded-For entry `PROXY_HOPS` from the right —
  the one the outermost trusted proxy appended — which defaults to 1 when `K_SERVICE` says it is on Cloud Run and 0
  elsewhere. Entries further left are the caller's own and spoofable. IPv6 callers are bucketed by /64.

## Cost

Per request, in Firestore operations:

- an unauthenticated or forged request: none;
- sign-in: one allowlist read, plus a transaction (two reads, up to two writes) for an allowed account;
- a sync: two reads in `requireAuth` (user, allowlist), one read per pulled entry (at least one for an empty pull),
  and for a push one read for the user, one per pushed entry, one write per winning entry plus the counter.

`/v1/healthcheck` deliberately touches nothing. The Firestore client is lazy, so a cold start costs no reads either.
Deploy with `--max-instances=1` (see README) so no bug or burst can scale the bill.

## Architecture

Only the standard library `net/http` (Go 1.22+ routing patterns), no framework. Hexagonal split:

- `internal/domain` — `User`, `Entry`. No persistence or transport concerns.
- `internal/usecases` — `UsersService` (sign-in, per-request authorisation, delete) and `SyncService` (validation,
  the conflict rule, paging). Each defines its narrow ports: `GoogleVerifier`, `Allowlist`, `UserRepository`,
  `EntryRepository`. Sentinels in `errors.go`: `ErrNotFound` (→ 404, or 401 for the session's own user),
  `ErrInvalidCredential` (401), `ErrNotAllowed` (403), `ValidationError` (400). A service never knows an HTTP code.
- `internal/infrastructure/persistence` — Firestore adapters. The layout is documented at the top of
  `firestore.go`. **`safeDocId` guards every `Doc()` call**: an id with a `/` would address a different path, and
  `Doc()` returns nil for one, which is a panic on the next call. Ids are validated before they get here; this is the
  last line, not the first.
- `internal/infrastructure` — `google.go` (the verifier), `config.go`, `router.go`, `middleware.go` (`requireAuth`,
  `cors`, `logRequest`, `recoverPanic`), `response.go` (`writeJSON`, `writeError`, `writeServiceError`,
  `writeBodyError`, `readJSON` — **every handler responds through these**, and decoder errors never reach the
  client), `handlers.go`.
- `cmd/api` — composition root. `cmd/allowlist` — grant, revoke and list access.
- `config/` — `TokenService` (HS256 JWT).

New endpoints follow the chain: domain → port + service method in `usecases` → adapter in `persistence` → handler →
route.

## Configuration

Environment first, flags override: `PORT`, `ENV`, `GOOGLE_CLIENT_ID`, `JWT_SECRET`, `CORS_ORIGINS`,
`GOOGLE_CLOUD_PROJECT`, `FIRESTORE_EMULATOR_HOST` (see `.env.example`).

- **`ENV` defaults to `production`, and that direction is deliberate.** `JWT_SECRET` and `CORS_ORIGINS` fall back
  to development values only when `ENV` is exactly `development` — the fallback secret is committed here, and anyone
  holding it could mint a token for any user id.
- **`GOOGLE_CLIENT_ID` has no fallback anywhere.** Without it no sign-in can verify; a server that started anyway
  would pass its health check and refuse every user.
- **Outside Google Cloud, without `FIRESTORE_EMULATOR_HOST`, the server exits at startup** — the Firestore client
  finds no credentials. That is the fail-fast we want, and the CI smoke test relies on both halves of it.
- **CORS is not optional**, and `Access-Control-Allow-Headers` must name every non-simple header the client sends —
  today `Authorization` and `Content-Type`. Miss one and the browser drops the request before sending it, which the
  client reports as "couldn't reach the server". `TestCORSEchoesOnlyAllowlistedOrigins` is the guard.

## Commands

```bash
make build | vet | test
make emulator                          # Firestore emulator on :8085 (gcloud component)
make test-emulator                     # every test, the Firestore ones included
GOOGLE_CLIENT_ID=… make run            # API on :4001 against the emulator
make allow email=you@example.com       # grant access in the emulator
```

## Testing

- `internal/infrastructure/handlers_test.go` — `httptest` against the real router with in-memory fakes that keep
  the repositories' contracts: sign-in and the allowlist, revocation, deleted accounts, isolation between accounts,
  the conflict rule, paging, envelope validation, body limits and CORS.
- `internal/infrastructure/google_test.go` — the claims `idtoken` leaves unchecked.
- `internal/usecases/sync_test.go` — clamping, de-duplication, the pull-only path, `Supersedes`.
- `internal/infrastructure/persistence/firestore_test.go` — **skipped unless `FIRESTORE_EMULATOR_HOST` is set.** The
  transactions, the gapless sequence under concurrency, concurrent first sign-ins and the paged delete are
  Firestore behaviour no fake can show. CI runs them against the emulator; each test uses its own `demo-` project.
- `config/jwt_test.go` — token creation and rejection.

`.github/workflows/server.yml` is a **separate workflow** from `ci.yml`, whose `paths-ignore` excludes `server/**` —
a server job added to that file would never run.
