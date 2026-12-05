package infrastructure

import (
	"net/http"
	"time"
)

// Ten attempts, then one every six seconds. Sign-in is rare, and each attempt with a genuine
// Google token costs an allowlist read.
const (
	authBurst  = 10
	authRefill = 6 * time.Second
)

func (app *Application) Router() http.Handler {
	mux := http.NewServeMux()
	authLimit := newRateLimiter(authBurst, authRefill, clientAddress(app.Cfg.ProxyHops))

	mux.HandleFunc("GET /v1/healthcheck", app.Healthcheck)

	mux.HandleFunc("POST /v1/auth/google", authLimit.limit(app.GoogleSignIn))

	mux.HandleFunc("POST /v1/sync", app.requireAuth(app.Sync))
	mux.HandleFunc("DELETE /v1/account", app.requireAuth(app.DeleteAccount))

	return recoverPanic(logRequest(app.cors(mux)))
}
