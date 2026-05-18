package persistence

import (
	"database/sql"
	"log"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExerciseRepo struct {
	db *sql.DB
}

func NewExerciseRepo() *ExerciseRepo {
	dbConnectionString := ""

	db, err := sql.Open("postgres", dbConnectionString)
	if err != nil {
		log.Fatalf("failed to open DB connection: %v", err)
	}

	return &ExerciseRepo{
		db: db,
	}
}

func (er ExerciseRepo) GetExercise(id string) *domain.Exercise {
	return nil
}

func (er ExerciseRepo) GetAllExercises() []*domain.Exercise {
	return nil
}

func (er ExerciseRepo) SaveExercise(n string, userId int) *domain.Exercise {
	return nil
}
