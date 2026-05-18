package infrastructure

import (
	"fmt"
	"net/http"
)

func (app *Application) HealthcheckHandler(w http.ResponseWriter, r *http.Request) {
	_, err := fmt.Fprintln(w, "first endpoint")
	if err != nil {
		// ...
	}
}

func (app *Application) GetExercises(w http.ResponseWriter, r *http.Request) {
	_, err := fmt.Fprintln(w, "all")
	if err != nil {
		// ...
	}
}
