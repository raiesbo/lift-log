package infrastructure

import (
	"errors"
	"io"
	"net/http"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

// maxBackupBytes caps an upload. A snapshot is the client's whole database as JSON; years of
// logging is well under a megabyte, so this is a guard against abuse, not a real ceiling.
const maxBackupBytes = 8 << 20

// Credentials are tiny, and these are the only two endpoints reachable without a token — so
// they are also the only ones where an unbounded body is an unauthenticated memory cost.
const maxCredentialsBytes = 4 << 10

type credentialsRequest struct {
	Email    string `json:"email"`
	Password string `json:"password"`
}

type authResponse struct {
	Token string       `json:"token"`
	User  *domain.User `json:"user"`
}

func (app *Application) Healthcheck(w http.ResponseWriter, r *http.Request) {
	status := "ok"
	code := http.StatusOK

	if app.DB == nil {
		writeJSON(w, http.StatusServiceUnavailable, map[string]string{"status": "degraded", "env": app.Cfg.Env})
		return
	}

	if err := app.DB.PingContext(r.Context()); err != nil {
		status = "degraded"
		code = http.StatusServiceUnavailable
	}

	writeJSON(w, code, map[string]string{"status": status, "env": app.Cfg.Env})
}

func (app *Application) Register(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxCredentialsBytes)

	var request credentialsRequest
	if err := readJSON(w, r, &request); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	user, err := app.UsersSrv.Register(r.Context(), request.Email, request.Password)
	if err != nil {
		writeServiceError(w, err)
		return
	}

	app.respondWithToken(w, http.StatusCreated, user)
}

func (app *Application) Login(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxCredentialsBytes)

	var request credentialsRequest
	if err := readJSON(w, r, &request); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	user, err := app.UsersSrv.Authenticate(r.Context(), request.Email, request.Password)
	if err != nil {
		writeServiceError(w, err)
		return
	}

	app.respondWithToken(w, http.StatusOK, user)
}

func (app *Application) Me(w http.ResponseWriter, r *http.Request) {
	user, err := app.UsersSrv.FindById(r.Context(), userIdFrom(r))
	if err != nil {
		writeServiceError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, user)
}

func (app *Application) DeleteMe(w http.ResponseWriter, r *http.Request) {
	if err := app.UsersSrv.Delete(r.Context(), userIdFrom(r)); err != nil {
		writeServiceError(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (app *Application) UploadBackup(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxBackupBytes)

	payload, err := io.ReadAll(r.Body)
	if err != nil {
		var tooLarge *http.MaxBytesError
		if errors.As(err, &tooLarge) {
			writeError(w, http.StatusRequestEntityTooLarge, "that backup is too large to store")
			return
		}
		writeError(w, http.StatusBadRequest, "couldn't read the request body")
		return
	}

	var deviceLabel *string
	if label := r.Header.Get("X-Device-Label"); label != "" {
		deviceLabel = &label
	}

	backup, err := app.BackupsSrv.Store(r.Context(), userIdFrom(r), payload, deviceLabel)
	if err != nil {
		writeServiceError(w, err)
		return
	}

	writeJSON(w, http.StatusCreated, backup)
}

func (app *Application) LatestBackup(w http.ResponseWriter, r *http.Request) {
	backup, err := app.BackupsSrv.Latest(r.Context(), userIdFrom(r))
	app.respondWithBackup(w, backup, err)
}

func (app *Application) GetBackup(w http.ResponseWriter, r *http.Request) {
	backup, err := app.BackupsSrv.Get(r.Context(), userIdFrom(r), r.PathValue("backupId"))
	app.respondWithBackup(w, backup, err)
}

func (app *Application) ListBackups(w http.ResponseWriter, r *http.Request) {
	backups, err := app.BackupsSrv.List(r.Context(), userIdFrom(r))
	if err != nil {
		writeServiceError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, backups)
}

func (app *Application) DeleteBackups(w http.ResponseWriter, r *http.Request) {
	if err := app.BackupsSrv.DeleteAll(r.Context(), userIdFrom(r)); err != nil {
		writeServiceError(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}

func (app *Application) respondWithToken(w http.ResponseWriter, status int, user *domain.User) {
	token, err := app.Tokens.Create(user.Id)
	if err != nil {
		writeServiceError(w, err)
		return
	}

	writeJSON(w, status, authResponse{Token: token, User: user})
}

func (app *Application) respondWithBackup(w http.ResponseWriter, backup *domain.Backup, err error) {
	if err != nil {
		if errors.Is(err, usecases.ErrNotFound) {
			writeError(w, http.StatusNotFound, "there's no backup stored for this account yet")
			return
		}
		writeServiceError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, backup)
}
