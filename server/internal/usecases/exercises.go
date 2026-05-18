package usecases

import (
	"fmt"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExercisesRepository interface {
	GetAllExercises() []*domain.Exercise
	GetExercise(id string) *domain.Exercise
	SaveExercise(n string, userId int) *domain.Exercise
}

type ExercisesService struct {
	exercisesRepository ExercisesRepository
}

func NewExerciseService(repo ExercisesRepository) *ExercisesService {
	return &ExercisesService{
		exercisesRepository: repo,
	}
}

func (es ExercisesService) CreateExercise(n string, userId int) (error, *domain.Exercise) {
	// Validation
	if n == "" {
		return fmt.Errorf(""), nil
	}

	if userId == 0 {
		return fmt.Errorf(""), nil
	}

	exercise := es.exercisesRepository.SaveExercise(n, userId)
	return nil, exercise
}

func (es ExercisesService) GetAllExercises() (error, []*domain.Exercise) {
	exercises := es.exercisesRepository.GetAllExercises()
	return nil, exercises
}

func (es ExercisesService) GetTodayExercises() (error, *domain.Exercise) {
	return nil, nil
}
