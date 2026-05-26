package main

import (
	"flag"
	"fmt"
	"net/http"

	"github.com/raiesbo/lift-log/internal/infrastructure"
	"github.com/raiesbo/lift-log/internal/infrastructure/persistence"
	"github.com/raiesbo/lift-log/internal/usecases"

	_ "github.com/lib/pq"
)

func main() {
	var cfg infrastructure.Config

	flag.StringVar(&cfg.Env, "Environment", "development", "Applications environment (development|staging|production)")
	flag.IntVar(&cfg.Port, "Port", 4001, "HTTP port")

	flag.Parse()

	exercisesRepo := persistence.NewExerciseRepo()
	usersRepo := persistence.NewUsersRepo()
	exercisesSrv := usecases.NewExerciseService(exercisesRepo)
	usersSrv := usecases.NewUsersService(usersRepo)
	app := infrastructure.Application{
		Cfg:          cfg,
		ExercisesSrv: exercisesSrv,
		UsersSrv:     usersSrv,
	}

	if err := http.ListenAndServe(fmt.Sprintf(":%d", cfg.Port), app.Router()); err != nil {
		panic(err)
	}
}
