package infrastructure

import "net/http"

func (app *Application) Router() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /v1/healthcheck", app.Healthcheck)

	mux.HandleFunc("POST /v1/auth/register", app.Register)
	mux.HandleFunc("POST /v1/auth/login", app.Login)

	mux.HandleFunc("GET /v1/me", app.requireAuth(app.Me))
	mux.HandleFunc("DELETE /v1/me", app.requireAuth(app.DeleteMe))

	mux.HandleFunc("PUT /v1/backups/latest", app.requireAuth(app.UploadBackup))
	mux.HandleFunc("GET /v1/backups/latest", app.requireAuth(app.LatestBackup))
	mux.HandleFunc("GET /v1/backups", app.requireAuth(app.ListBackups))
	mux.HandleFunc("GET /v1/backups/{backupId}", app.requireAuth(app.GetBackup))
	mux.HandleFunc("DELETE /v1/backups", app.requireAuth(app.DeleteBackups))

	return recoverPanic(logRequest(app.cors(mux)))
}
