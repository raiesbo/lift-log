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

// GetExercise handler
func (app *Application) GetExercise(w http.ResponseWriter, r *http.Request) {
	exerciseId, err := strconv.Atoi(r.PathValue("exerciseId"))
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
	if _, err = w.Write(js); err != nil {
		panic(err)
	}
}

// CreateExercise handler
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

// DeleteExercise handler
func (app *Application) DeleteExercise(w http.ResponseWriter, r *http.Request) {
	exerciseId, err := strconv.Atoi(r.PathValue("exerciseId"))
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	if err = app.ExercisesSrv.DeleteExercise(exerciseId); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	w.WriteHeader(http.StatusCreated)
}

// GetExercises serves as GetAllExercises handler
func (app *Application) GetExercises(w http.ResponseWriter, r *http.Request) {
	exercises, err := app.ExercisesSrv.GetAllExercises()
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	js, err := json.Marshal(exercises)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	js = append(js, '\n')

	w.Header().Add("Content-Type", "application/json")
	w.WriteHeader(http.StatusOK)
	if _, err = w.Write(js); err != nil {
		panic(err)
	}
}

func (app *Application) CreateSet(w http.ResponseWriter, r *http.Request) {
	exerciseId, err := strconv.Atoi(r.PathValue("exerciseId"))
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		if _, err = fmt.Fprintf(w, "error while parsing the exercise id: %v\n", err); err != nil {
			panic(err)
		}
		return
	}

	type createSetBody struct {
		Num    int `json:"num"`
		Weight int `json:"weight"`
	}

	var body createSetBody

	if err = json.NewDecoder(r.Body).Decode(&body); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		if _, err = fmt.Fprintf(w, "error while decoding the body: %v\n", err); err != nil {
			panic(err)
		}
		return
	}

	if err = app.ExercisesSrv.CreateSet(exerciseId, body.Num, body.Weight); err != nil {
		w.WriteHeader(http.StatusBadRequest)
	} else {
		w.WriteHeader(http.StatusCreated)
	}
}

// DeleteSet handler
func (app *Application) DeleteSet(w http.ResponseWriter, r *http.Request) {
	exerciseId, err := strconv.Atoi(r.PathValue("exerciseId"))
	if err != nil {
		panic(err)
	}

	setId, err := strconv.Atoi(r.PathValue("setId"))
	if err != nil {
		panic(err)
	}

	if err = app.ExercisesSrv.DeleteSet(exerciseId, setId); err != nil {
		w.WriteHeader(http.StatusBadRequest)
	} else {
		w.WriteHeader(http.StatusCreated)
	}
}

// CreateUser handler
func (app *Application) CreateUser(w http.ResponseWriter, r *http.Request) {
	if r.Header.Get("Content-Type") != "application/json" {
		http.Error(w, "Content-Type must be application/json", http.StatusUnsupportedMediaType)
		return
	}

	var body struct {
		Name     string `json:"name"`
		Email    string `json:"email"`
		Password string `json:"password"`
	}

	if err := json.NewDecoder(r.Body).Decode(&body); err != nil {
		panic(err)
	}

	if err := app.UsersSrv.CreateUser(body.Name, body.Email, body.Password); err != nil {
		panic(err)
	}

	w.WriteHeader(http.StatusCreated)
}

// FindUser handler
func (app *Application) FindUser(w http.ResponseWriter, r *http.Request) {
	userId, err := strconv.Atoi(r.PathValue("userId"))
	if err != nil {
		panic(err)
	}

	user, err := app.UsersSrv.FindById(userId)
	if err != nil {
		panic(err)
	}

	js, err := json.Marshal(user)
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	js = append(js, '\n')

	w.WriteHeader(http.StatusOK)
	w.Header().Set("Content-Type", "application/json")
	if _, err = w.Write(js); err != nil {
		panic(err)
	}
}

// DeleteUser handler
func (app *Application) DeleteUser(w http.ResponseWriter, r *http.Request) {
	userId, err := strconv.Atoi(r.PathValue("userId"))
	if err != nil {
		panic(err)
	}

	if err = app.UsersSrv.Delete(userId); err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}

	w.WriteHeader(http.StatusOK)
}
