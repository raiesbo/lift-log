package infrastructure

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"slices"
	"strings"
	"time"

	"github.com/raiesbo/lift-log/internal/usecases"
)

type contextKey string

const userIdContextKey contextKey = "userId"

// userIdFrom is only ever called from a handler behind requireAuth, which is what makes the
// missing case a programming error rather than an unauthenticated request.
func userIdFrom(r *http.Request) string {
	userId, _ := r.Context().Value(userIdContextKey).(string)
	return userId
}

// requireAuth admits a request only for an account that still exists *and* is still on the
// allowlist. A token outlives both: deleting the account turns it into a 401 the client signs out
// on, and taking someone off the allowlist into a 403 on their very next request.
func (app *Application) requireAuth(next http.HandlerFunc) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		header := r.Header.Get("Authorization")
		token, found := strings.CutPrefix(header, "Bearer ")
		if !found || strings.TrimSpace(token) == "" {
			writeError(w, http.StatusUnauthorized, "authentication required")
			return
		}

		// Signature and expiry first: a forged or stale token costs no datastore read.
		userId, err := app.Tokens.UserId(strings.TrimSpace(token))
		if err != nil {
			writeError(w, http.StatusUnauthorized, "your session has expired — sign in again")
			return
		}

		if _, err := app.UsersSrv.Authorize(r.Context(), userId); err != nil {
			if errors.Is(err, usecases.ErrNotFound) {
				writeError(w, http.StatusUnauthorized, "your session has expired — sign in again")
				return
			}
			writeServiceError(w, err)
			return
		}

		ctx := context.WithValue(r.Context(), userIdContextKey, userId)
		next(w, r.WithContext(ctx))
	}
}

// cors answers preflights and echoes only allowlisted origins. The client is served from a
// different port in every environment, so this is required rather than optional.
func (app *Application) cors(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		origin := r.Header.Get("Origin")

		if origin != "" && slices.Contains(app.Cfg.CORSOrigins, origin) {
			w.Header().Set("Access-Control-Allow-Origin", origin)
			w.Header().Set("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")
			// Every non-simple header the client sends must be listed here or the browser
			// refuses the request before it leaves — and the failure surfaces to the user as
			// "couldn't reach the server", which points at their network instead of at this line.
			w.Header().Set("Access-Control-Allow-Headers", "Authorization, Content-Type")
			w.Header().Set("Access-Control-Max-Age", "300")
		}
		w.Header().Add("Vary", "Origin")

		if r.Method == http.MethodOptions {
			w.WriteHeader(http.StatusNoContent)
			return
		}

		next.ServeHTTP(w, r)
	})
}

func logRequest(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		started := time.Now()
		recorder := &statusRecorder{ResponseWriter: w, status: http.StatusOK}

		next.ServeHTTP(recorder, r)

		slog.Info("request",
			"method", r.Method,
			"path", r.URL.Path,
			"status", recorder.status,
			"duration", time.Since(started).String(),
		)
	})
}

func recoverPanic(next http.Handler) http.Handler {
	return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		defer func() {
			if recovered := recover(); recovered != nil {
				slog.Error("recovered panic", "error", recovered, "path", r.URL.Path)
				w.Header().Set("Connection", "close")
				writeError(w, http.StatusInternalServerError, "something went wrong")
			}
		}()

		next.ServeHTTP(w, r)
	})
}

type statusRecorder struct {
	http.ResponseWriter
	status int
}

func (sr *statusRecorder) WriteHeader(status int) {
	sr.status = status
	sr.ResponseWriter.WriteHeader(status)
}
