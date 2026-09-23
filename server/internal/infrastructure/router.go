package infrastructure

import (
	"net/http"
	"time"
)

// Ten attempts, then one every six seconds. Generous for a person mistyping a password, slow
// enough that guessing one — or tying up CPU with bcrypt — isn't practical.
const (
	authBurst  = 10
	authRefill = 6 * time.Second
)

func (app *Application) Router() http.Handler {
	mux := http.NewServeMux()
	authLimit := newRateLimiter(authBurst, authRefill)

	mux.HandleFunc("GET /v1/healthcheck", app.Healthcheck)

	mux.HandleFunc("POST /v1/auth/register", authLimit.limit(app.Register))
	mux.HandleFunc("POST /v1/auth/login", authLimit.limit(app.Login))

	mux.HandleFunc("GET /v1/me", app.requireAuth(app.Me))
	mux.HandleFunc("DELETE /v1/me", app.requireAuth(app.DeleteMe))

	mux.HandleFunc("PUT /v1/backups/latest", app.requireAuth(app.UploadBackup))
	mux.HandleFunc("GET /v1/backups/latest", app.requireAuth(app.LatestBackup))
	mux.HandleFunc("GET /v1/backups", app.requireAuth(app.ListBackups))
	mux.HandleFunc("GET /v1/backups/{backupId}", app.requireAuth(app.GetBackup))
	mux.HandleFunc("DELETE /v1/backups", app.requireAuth(app.DeleteBackups))

	return recoverPanic(logRequest(app.cors(mux)))
}
