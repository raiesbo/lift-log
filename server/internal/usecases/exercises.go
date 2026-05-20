package usecases

import (
	"fmt"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExercisesRepository interface {
	CreateExercise() error
	GetExercise(id int) (*domain.Exercise, error)
	GetAllExercises() ([]*domain.Exercise, error)
}

type ExercisesService struct {
	exercisesRepository ExercisesRepository
}

func NewExerciseService(repo ExercisesRepository) *ExercisesService {
	return &ExercisesService{
		exercisesRepository: repo,
	}
}

// CreateExercise service implementation
func (es ExercisesService) CreateExercise(n string, userId int) error {
	if n == "" {
		return fmt.Errorf("")
	}

	if userId == 0 {
		return fmt.Errorf("")
	}

	return es.exercisesRepository.CreateExercise()
}

// GetExercise service function implementation
func (es ExercisesService) GetExercise(id int) (*domain.Exercise, error) {
	if id == 0 {
		return nil, fmt.Errorf("")
	}

	return es.exercisesRepository.GetExercise(id)
}

func (es ExercisesService) GetAllExercises() ([]*domain.Exercise, error) {
	return es.exercisesRepository.GetAllExercises()
}

func (es ExercisesService) GetTodayExercises() (*domain.Exercise, error) {
	return nil, nil
}
