package usecases

import (
	"fmt"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExercisesRepository interface {
	CreateExercise(typeId int) error
	GetExercise(exerciseId int) (*domain.Exercise, error)
	DeleteExercise(exerciseId int) error
	GetAllExercises() ([]*domain.Exercise, error)
	CreateSet(exerciseId, num, weight int) error
	DeleteSet(exerciseId, setId int) error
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
func (es ExercisesService) GetExercise(exerciseId int) (*domain.Exercise, error) {
	if exerciseId <= 0 {
		return nil, fmt.Errorf("invalid exercise id: %d", exerciseId)
	}

	return es.exercisesRepository.GetExercise(exerciseId)
}

// DeleteExercise removes an exercise its ID
func (es ExercisesService) DeleteExercise(exerciseId int) error {
	if exerciseId <= 0 {
		return fmt.Errorf("invalid exercise id: %d", exerciseId)
	}

	return es.exercisesRepository.DeleteExercise(exerciseId)
}

// GetAllExercises returns all the available stores exercises with the exercise type and set information
func (es ExercisesService) GetAllExercises() ([]*domain.Exercise, error) {
	return es.exercisesRepository.GetAllExercises()
}

// CreateSet creates a new set for a specific exercise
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

// DeleteSet removes an exercise set identified by its ID
func (es ExercisesService) DeleteSet(exerciseId, setId int) error {
	if exerciseId <= 0 {
		return fmt.Errorf("invalid exercise id: %d", exerciseId)
	}

	if setId <= 0 {
		return fmt.Errorf("invalid set id: %d", setId)
	}

	return es.exercisesRepository.DeleteSet(exerciseId, setId)
}
