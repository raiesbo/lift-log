package infrastructure

import "net/http"

func (app *Application) Router() http.Handler {
	mux := http.NewServeMux()

	// Testing
	mux.HandleFunc("GET /v1/healthcheck", app.HealthcheckHandler)

	// Users
	mux.HandleFunc("POST /v1/users", app.CreateUser)
	mux.HandleFunc("GET /v1/users/{userId}", app.FindUser)
	mux.HandleFunc("DELETE /v1/users/{userId}", app.DeleteUser)

	// Exercises
	mux.HandleFunc("GET /v1/exercises", app.GetExercises)
	mux.HandleFunc("POST /v1/exercises", app.CreateExercise)
	mux.HandleFunc("DELETE /v1/exercises/{exerciseId}", app.DeleteExercise)
	mux.HandleFunc("GET /v1/exercises/{exerciseId}", app.GetExercise)
	mux.HandleFunc("POST /v1/exercises/{exerciseId}/sets", app.CreateSet)
	mux.HandleFunc("DELETE /v1/exercises/{exerciseId}/sets/{setId}", app.DeleteSet)

	return mux
}
