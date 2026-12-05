package infrastructure

import (
	"errors"
	"net/http"

	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

// The only endpoint reachable without a token, so the only one where an unbounded body is an
// unauthenticated memory cost. A Google credential is about 1KB.
const maxSignInBytes = 8 << 10

// MaxChangesPerRequest entries of a few hundred bytes each fit many times over. The cap is what
// keeps one request well inside a single datastore transaction.
const maxSyncBytes = 4 << 20

type signInRequest struct {
	Credential string `json:"credential"`
}

type authResponse struct {
	Token string       `json:"token"`
	User  *domain.User `json:"user"`
}

type syncRequest struct {
	// Null on a device's first sync with this account.
	Cursor  *string        `json:"cursor"`
	Changes []domain.Entry `json:"changes"`
}

// Healthcheck answers without touching the datastore: Cloud Run probes it, and a probe that cost a
// read would bill for every container start.
func (app *Application) Healthcheck(w http.ResponseWriter, _ *http.Request) {
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok", "env": app.Cfg.Env})
}

func (app *Application) GoogleSignIn(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxSignInBytes)

	var request signInRequest
	if err := readJSON(w, r, &request); err != nil {
		writeBodyError(w, err)
		return
	}

	user, err := app.UsersSrv.SignIn(r.Context(), request.Credential)
	if err != nil {
		writeServiceError(w, err)
		return
	}

	token, err := app.Tokens.Create(user.Id)
	if err != nil {
		writeServiceError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, authResponse{Token: token, User: user})
}

func (app *Application) Sync(w http.ResponseWriter, r *http.Request) {
	r.Body = http.MaxBytesReader(w, r.Body, maxSyncBytes)

	var request syncRequest
	if err := readJSON(w, r, &request); err != nil {
		writeBodyError(w, err)
		return
	}

	result, err := app.SyncSrv.Sync(r.Context(), userIdFrom(r), request.Cursor, request.Changes)
	if err != nil {
		// The account was deleted between the auth check and the write: the same 401 as any later request.
		if errors.Is(err, usecases.ErrNotFound) {
			writeError(w, http.StatusUnauthorized, "your session has expired — sign in again")
			return
		}
		writeServiceError(w, err)
		return
	}

	writeJSON(w, http.StatusOK, result)
}

func (app *Application) DeleteAccount(w http.ResponseWriter, r *http.Request) {
	if err := app.UsersSrv.Delete(r.Context(), userIdFrom(r)); err != nil {
		writeServiceError(w, err)
		return
	}

	w.WriteHeader(http.StatusNoContent)
}
