package usecases

import (
	"fmt"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExercisesRepository interface {
	CreateExercise(typeId int) error
	GetExercise(id int) (*domain.Exercise, error)
	GetAllExercises() ([]*domain.Exercise, error)
	CreateSet(exerciseId, num, weight int) error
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
func (es ExercisesService) CreateExercise(typeId int) error {
	if typeId < 0 {
		return fmt.Errorf("invalid exercise type id")
	}

	return es.exercisesRepository.CreateExercise(typeId)
}

// GetExercise service function implementation
func (es ExercisesService) GetExercise(id int) (*domain.Exercise, error) {
	if id <= 0 {
		return nil, fmt.Errorf("invalid exercise id: %d", id)
	}

	return es.exercisesRepository.GetExercise(id)
}

func (es ExercisesService) GetAllExercises() ([]*domain.Exercise, error) {
	return es.exercisesRepository.GetAllExercises()
}

func (es ExercisesService) CreateSet(exerciseId, num, weight int) error {
	if exerciseId <= 0 {
		return fmt.Errorf("invalid exercise id: %d", exerciseId)
	}

	if num <= 0 {
		return fmt.Errorf("invalid number of repetitions: %d", num)
	}

	if weight <= 0 {
		return fmt.Errorf("invalid set weight: %d", weight)
	}

	return es.exercisesRepository.CreateSet(exerciseId, num, weight)
}
