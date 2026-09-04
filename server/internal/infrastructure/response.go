package infrastructure

import (
	"encoding/json"
	"errors"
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
	case errors.Is(err, usecases.ErrEmailTaken):
		writeError(w, http.StatusConflict, usecases.ErrEmailTaken.Error())
	case errors.Is(err, usecases.ErrInvalidCredentials):
		writeError(w, http.StatusUnauthorized, usecases.ErrInvalidCredentials.Error())
	default:
		slog.Error("unhandled service error", "error", err)
		writeError(w, http.StatusInternalServerError, "something went wrong")
	}
}

func readJSON(w http.ResponseWriter, r *http.Request, destination any) error {
	decoder := json.NewDecoder(r.Body)
	decoder.DisallowUnknownFields()

	if err := decoder.Decode(destination); err != nil {
		return errors.New("the request body isn't valid JSON")
	}

	return nil
}
