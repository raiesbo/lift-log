package infrastructure

import (
	"encoding/json"
	"fmt"
	"net/http"
)

func (app *Application) HealthcheckHandler(w http.ResponseWriter, r *http.Request) {
	_, err := fmt.Fprintln(w, "first endpoint")
	if err != nil {
		// ...
	}
}

func (app *Application) GetExercise(w http.ResponseWriter, r *http.Request) {
	// Parse the id from the URL
	params := r.Context().Value("id")

	fmt.Println("params", params)

	exercise, err := app.ExercisesSrv.GetExercise(0)
	if err != nil {
		return
	}

	js, err := json.Marshal(exercise)
	if err != nil {
		return
	}

	js = append(js, '\n')

	w.Header().Add("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(js)

	return
}

func (app *Application) CreateExercise(w http.ResponseWriter, r *http.Request) {
	err := app.ExercisesSrv.CreateExercise("", 0)
	if err != nil {
		return
	}

	w.WriteHeader(http.StatusCreated)
}

func (app *Application) GetExercises(w http.ResponseWriter, r *http.Request) {
	exercises, err := app.ExercisesSrv.GetAllExercises()
	if err != nil {
		return
	}

	js, err := json.Marshal(exercises)
	if err != nil {
		return
	}

	js = append(js, '\n')

	w.Header().Add("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(js)

	return
}
