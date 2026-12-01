# Lift Log — server

An optional backup API for the [client](../client). With an account, a device can upload a copy of its log and
another device can download it. The client never depends on this service: without it, the app works exactly the
same, offline.

The server stores each upload as a single snapshot: the same JSON the client exports to a backup file. It doesn't
read the workouts inside. It keeps the five most recent snapshots per account, so a bad upload from an out-of-date
device can be undone.

Built with Go's standard `net/http` (no framework), `database/sql` against Postgres (no ORM), bcrypt and HS256 JWTs.

## Getting started

Requires Go (see `go.mod`), a running Postgres and [golang-migrate](https://github.com/golang-migrate/migrate).

```bash
make migrate   # apply migrations to DATABASE_URL (defaults to local Postgres)
make run       # http://localhost:4001
```

Or bring up the whole stack (Postgres, migrations, API and client) from the repo root with `docker compose up --build`.

## Configuration

Settings come from environment variables; see [`.env.example`](.env.example).

| Variable       | Purpose                                         |
| -------------- | ----------------------------------------------- |
| `PORT`         | HTTP port, default `4001`                       |
| `ENV`          | `development`, `staging` or `production` (default) |
| `DATABASE_URL` | Postgres connection string                      |
| `JWT_SECRET`   | Token signing secret (`openssl rand -base64 48`) |
| `CORS_ORIGINS` | Comma-separated origins the client is served from |

`ENV` defaults to `production` on purpose. `DATABASE_URL`, `JWT_SECRET` and `CORS_ORIGINS` only fall back to
built-in values when `ENV=development`. Outside development, a missing value stops the server at startup instead of
running it with a publicly known signing secret.

## API

| Method   | Path                     | Auth | Purpose                               |
| -------- | ------------------------ | ---- | ------------------------------------- |
| `GET`    | `/v1/healthcheck`        |      | Liveness                              |
| `POST`   | `/v1/auth/register`      |      | Create an account, returns a token    |
| `POST`   | `/v1/auth/login`         |      | Exchange credentials for a token      |
| `GET`    | `/v1/me`                 | ✓    | The current account                   |
| `DELETE` | `/v1/me`                 | ✓    | Delete the account and its backups    |
| `PUT`    | `/v1/backups/latest`     | ✓    | Upload a snapshot                     |
| `GET`    | `/v1/backups/latest`     | ✓    | Download the newest snapshot          |
| `GET`    | `/v1/backups`            | ✓    | List the retained snapshots           |
| `GET`    | `/v1/backups/{backupId}` | ✓    | Download a specific snapshot          |
| `DELETE` | `/v1/backups`            | ✓    | Delete every snapshot                 |

Authenticated routes take `Authorization: Bearer <token>`. Register and login are rate-limited per IP.

## Tests

```bash
make test
```

The persistence tests are skipped unless `TEST_DATABASE_URL` points at a migrated database. CI provides one.
