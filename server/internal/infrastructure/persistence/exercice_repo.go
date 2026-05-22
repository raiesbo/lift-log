package persistence

import (
	"database/sql"
	"fmt"
	"log"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExerciseRepo struct {
	db *sql.DB
}

func NewExerciseRepo() *ExerciseRepo {
	dbConnectionString := "postgres://postgres:postgres@localhost/postgres?sslmode=disable"

	db, err := sql.Open("postgres", dbConnectionString)
	if err != nil {
		log.Fatalf("failed to open DB connection: %v", err)
	}

	return &ExerciseRepo{
		db: db,
	}
}

func (er ExerciseRepo) CreateExercise() error {
	query := `
INSERT INTO exercises (created_at)
VALUES (NOW())
RETURNING id, created_at
`

	rows, err := er.db.Query(query)
	if err != nil {
		fmt.Println(err)
		return err
	}

	defer func() {
		err = rows.Close()
		if err != nil {
			panic(err)
		}
	}()

	return nil
}

func (er ExerciseRepo) GetExercise(id int) (*domain.Exercise, error) {
	exercise := domain.Exercise{}

	query := "SELECT id, created_at FROM exercises WHERE id = $1"
	args := []any{id}

	err := er.db.QueryRow(query, args...).Scan(&exercise.Id, &exercise.CreatedAt)
	if err != nil {
		return nil, err
	}

	return &exercise, nil
}

func (er ExerciseRepo) GetAllExercises() ([]*domain.Exercise, error) {
	var exercises []*domain.Exercise

	query := `
SELECT id, created_at FROM exercises
`

	rows, err := er.db.Query(query)
	if err != nil {
		panic(err)
	}

	defer func() {
		err = rows.Close()
		if err != nil {
			panic(err)
		}
	}()

	for rows.Next() {
		var exercise domain.Exercise
		err = rows.Scan(
			&exercise.Id,
			&exercise.CreatedAt,
		)
		if err != nil {
			fmt.Println("error scanning exercise: ", err)
		} else {
			exercises = append(exercises, &exercise)
		}
	}

	return exercises, nil
}

func (er ExerciseRepo) CreateSet(n string, userId int) *domain.Exercise {
	return nil
}
