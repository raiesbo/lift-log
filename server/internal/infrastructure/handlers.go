package infrastructure

import (
	"encoding/json"
	"fmt"
	"net/http"
	"strconv"
)

func (app *Application) HealthcheckHandler(w http.ResponseWriter, r *http.Request) {
	_, err := fmt.Fprintln(w, "first endpoint")
	if err != nil {
		// ...
	}
}

func (app *Application) GetExercise(w http.ResponseWriter, r *http.Request) {
	exerciseId, err := strconv.Atoi(r.PathValue("id"))
	if err != nil {
		panic(err)
	}

	exercise, err := app.ExercisesSrv.GetExercise(exerciseId)
	if err != nil {
		panic(err)
	}

	js, err := json.Marshal(exercise)
	if err != nil {
		panic(err)
	}

	js = append(js, '\n')

	w.Header().Add("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	w.Write(js)

	return
}

func (app *Application) CreateExercise(w http.ResponseWriter, r *http.Request) {
	type createExerciseBody struct {
		ExerciseTypeId int `json:"typeId"`
	}

	var body createExerciseBody

	err := json.NewDecoder(r.Body).Decode(&body)
	if err != nil {
		panic(err)
	}

	err = app.ExercisesSrv.CreateExercise(body.ExerciseTypeId)
	if err != nil {
		panic(err)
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

func (app *Application) CreateSet(w http.ResponseWriter, r *http.Request) {
	exerciseId, err := strconv.Atoi(r.PathValue("id"))
	if err != nil {
		panic(err)
	}

	type createSetBody struct {
		Num    int `json:"num"`
		Weight int `json:"weight"`
	}

	var body createSetBody

	if err = json.NewDecoder(r.Body).Decode(&body); err != nil {
		panic(err)
	}

	if err = app.ExercisesSrv.CreateSet(exerciseId, body.Num, body.Weight); err != nil {
		w.WriteHeader(http.StatusBadRequest)
	} else {
		w.WriteHeader(http.StatusCreated)
	}
}
