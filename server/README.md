# Lift Log — server

Keeps a signed-in lifter's log in sync between their devices. The [client](../client) never depends on it: without
an account, or without a reachable server, the app works exactly the same, offline.

Access is **invite-only**. People sign in with Google, and only accounts on an allowlist you keep in Firestore can
sync. There is no sign-up. Everyone else uses the app on their own device.

Each record (a set, a day, a routine, a weigh-in) syncs on its own. The newest change wins, deletions are kept so
every device hears of them, and the server never reads what is inside a record.

Built with Go's standard `net/http`, Firestore, and HS256 JWTs. Runs on Cloud Run, scaled to zero.

## Local development

You need Go (see `go.mod`), a Google OAuth web client id (see step 3 below), and the Firestore emulator, which comes
with the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install):

```bash
gcloud components install cloud-firestore-emulator

make emulator                                         # terminal 1: Firestore on :8085
make allow email=you@example.com                      # terminal 2: let yourself in
GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com make run   # API on :4001
```

Or run everything — emulator, API and client — from the repo root:

```bash
GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com docker compose up --build
make allow email=you@example.com   # the emulator starts empty, and forgets everything when stopped
```

Add `http://localhost:5173` and `http://localhost:8080` to the OAuth client's authorized JavaScript origins.

## Deploying to Google Cloud

Run these once, with the [gcloud CLI](https://cloud.google.com/sdk/docs/install) signed in. Replace `PROJECT`,
`REGION` (for example `europe-west1`) and the Cloudflare Pages URL with your own.

**1. Project and APIs**

```bash
gcloud config set project PROJECT
gcloud services enable run.googleapis.com firestore.googleapis.com secretmanager.googleapis.com \
  cloudbuild.googleapis.com artifactregistry.googleapis.com
```

**2. Firestore.** The free tier covers only the `(default)` database.

```bash
gcloud firestore databases create --location=REGION --type=firestore-native
```

**3. Sign in with Google.** In the console, open **Google Auth Platform**:

- Branding / Audience: an **External** app. Leaving it in **Testing** and listing your users as test users adds a
  second gate in front of the allowlist, enforced by Google itself.
- Clients → **Create client** → *Web application*. Under *Authorized JavaScript origins* add your Cloudflare Pages
  URL (and the localhost ones above for development). No redirect URIs are needed.

The client id it shows is `GOOGLE_CLIENT_ID` here and `VITE_GOOGLE_CLIENT_ID` in the client build.

**4. The signing secret and a service account**

```bash
openssl rand -base64 48 | gcloud secrets create lift-log-jwt --data-file=-

gcloud iam service-accounts create lift-log-api
SA=lift-log-api@PROJECT.iam.gserviceaccount.com
gcloud projects add-iam-policy-binding PROJECT --member=serviceAccount:$SA --role=roles/datastore.user
gcloud secrets add-iam-policy-binding lift-log-jwt --member=serviceAccount:$SA --role=roles/secretmanager.secretAccessor
```

The service account can read and write Firestore and read that one secret, nothing else.

**5. Deploy**

```bash
gcloud run deploy lift-log-api --source . --region=REGION \
  --service-account=$SA \
  --allow-unauthenticated \
  --min-instances=0 --max-instances=1 --cpu-throttling --memory=256Mi \
  --set-env-vars=ENV=production,GOOGLE_CLIENT_ID=<id>.apps.googleusercontent.com,CORS_ORIGINS=https://<your-app>.pages.dev \
  --set-secrets=JWT_SECRET=lift-log-jwt:latest
```

- `--allow-unauthenticated` is right here. The browser can't present a Cloud Run IAM identity, so the API does its
  own authentication, and every route except sign-in and the health check requires it.
- `--min-instances=0` means nothing runs, and nothing is billed, between syncs.
- `--max-instances=1` caps what any bug or burst can cost.

**6. Let people in.** In the Firestore console, create a collection `allowedUsers` with a document whose ID is the
person's email in lower case. It needs no fields. Delete the document to revoke access; it takes effect on their
next sync. Or, from this directory, using your own credentials:

```bash
gcloud auth application-default login
GOOGLE_CLOUD_PROJECT=PROJECT go run ./cmd/allowlist add you@example.com
GOOGLE_CLOUD_PROJECT=PROJECT go run ./cmd/allowlist list
```

**7. Build the client** on Cloudflare Pages with `VITE_API_URL` set to the Cloud Run URL and `VITE_GOOGLE_CLIENT_ID`
to the client id.

**8. Set a budget alert** (Billing → Budgets & alerts), for example at $1. The service is designed to stay inside the
free tiers. The alert is how you'd find out it didn't.

## Configuration

| Variable                  | Purpose                                                              |
| ------------------------- | -------------------------------------------------------------------- |
| `PORT`                    | HTTP port, default `4001` (Cloud Run sets it)                        |
| `ENV`                     | `development`, `staging` or `production` (default)                   |
| `GOOGLE_CLIENT_ID`        | The OAuth web client sign-in runs under. Required everywhere         |
| `JWT_SECRET`              | Session signing secret, 32+ bytes outside development                |
| `CORS_ORIGINS`            | Comma-separated origins the client is served from                    |
| `GOOGLE_CLOUD_PROJECT`    | Detected on Cloud Run; `demo-lift-log` in development                |
| `FIRESTORE_EMULATOR_HOST` | Use a local emulator instead of Google Cloud                         |
| `PROXY_HOPS`              | Proxies appending to X-Forwarded-For; `1` on Cloud Run, else `0`     |

`ENV` defaults to `production` on purpose: `JWT_SECRET` and `CORS_ORIGINS` fall back to built-in values only when
`ENV=development`, so a deployment that forgets one stops at startup instead of running with a publicly known secret.

## API

| Method   | Path               | Auth | Purpose                                                        |
| -------- | ------------------ | ---- | -------------------------------------------------------------- |
| `GET`    | `/v1/healthcheck`  |      | Liveness. Touches no data                                      |
| `POST`   | `/v1/auth/google`  |      | `{credential}` → `{token, user}`. 403 if not on the allowlist  |
| `POST`   | `/v1/sync`         | ✓    | `{cursor, changes}` → `{cursor, changes, more}`                |
| `DELETE` | `/v1/account`      | ✓    | Delete the account and everything synced to it                 |

Authenticated routes take `Authorization: Bearer <token>`, and answer 401 when the session is gone and 403 when
the account has been taken off the allowlist. Sign-in is rate-limited.

## Tests

```bash
make test            # the Firestore tests skip without an emulator
make test-emulator   # with `make emulator` running: everything
```
