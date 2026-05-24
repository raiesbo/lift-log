package infrastructure

import "net/http"

func (app *Application) Router() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /v1/exercises", app.GetExercises)
	mux.HandleFunc("POST /v1/exercises", app.CreateExercise)
	mux.HandleFunc("GET /v1/exercises/{id}", app.GetExercise)
	mux.HandleFunc("POST /v1/exercises/{id}/sets", app.CreateSet)

	return mux
}
