package infrastructure

import "net/http"

func (app *Application) Router() http.Handler {
	mux := http.NewServeMux()

	mux.HandleFunc("GET /v1/exercices", app.GetExercises)

	return mux
}
