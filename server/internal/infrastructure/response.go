package infrastructure

import (
	"encoding/json"
	"errors"
	"fmt"
	"log/slog"
	"net/http"

	"github.com/raiesbo/lift-log/internal/usecases"
)

type errorResponse struct {
	Error string `json:"error"`
}

func writeJSON(w http.ResponseWriter, status int, data any) {
	body, err := json.Marshal(data)
	if err != nil {
		slog.Error("failed to marshal response", "error", err)
		http.Error(w, `{"error":"something went wrong"}`, http.StatusInternalServerError)
		return
	}

	w.Header().Set("Content-Type", "application/json")
	// Every response is either a session token or someone's log: nothing in between may keep a copy.
	w.Header().Set("Cache-Control", "no-store")
	w.Header().Set("X-Content-Type-Options", "nosniff")
	w.WriteHeader(status)
	_, _ = w.Write(body)
}

func writeError(w http.ResponseWriter, status int, message string) {
	writeJSON(w, status, errorResponse{Error: message})
}

// writeServiceError maps the usecases sentinels onto status codes. Anything unrecognised is a
// 500 with a generic message — an internal error's text is for the log, not the client.
func writeServiceError(w http.ResponseWriter, err error) {
	var validationErr usecases.ValidationError

	switch {
	case errors.As(err, &validationErr):
		writeError(w, http.StatusBadRequest, validationErr.Message)
	case errors.Is(err, usecases.ErrNotFound):
		writeError(w, http.StatusNotFound, "not found")
	case errors.Is(err, usecases.ErrInvalidCredential):
		writeError(w, http.StatusUnauthorized, usecases.ErrInvalidCredential.Error())
	case errors.Is(err, usecases.ErrNotAllowed):
		writeError(w, http.StatusForbidden, usecases.ErrNotAllowed.Error())
	default:
		slog.Error("unhandled service error", "error", err)
		writeError(w, http.StatusInternalServerError, "something went wrong")
	}
}

func readJSON(w http.ResponseWriter, r *http.Request, destination any) error {
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(destination); err != nil {
		// Passed through wrapped so a caller can still tell an oversized body from a malformed one.
		return fmt.Errorf("the request body isn't valid JSON: %w", err)
	}
	// A second value after the first is a malformed body too, not something to silently ignore.
	if decoder.More() {
		return errors.New("the request body isn't valid JSON")
	}

	return nil
}

// writeBodyError answers a body readJSON refused. The decoder's own message stays in the server:
// it names struct fields, which is detail a client has no use for.
func writeBodyError(w http.ResponseWriter, err error) {
	var tooLarge *http.MaxBytesError
	if errors.As(err, &tooLarge) {
		writeError(w, http.StatusRequestEntityTooLarge, "that request is too large")
		return
	}
	writeError(w, http.StatusBadRequest, "the request body isn't valid JSON")
}
