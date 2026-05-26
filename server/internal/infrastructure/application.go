package infrastructure

import "github.com/raiesbo/lift-log/internal/usecases"

type Application struct {
	Cfg          Config
	ExercisesSrv *usecases.ExercisesService
	UsersSrv     *usecases.UsersService
}
