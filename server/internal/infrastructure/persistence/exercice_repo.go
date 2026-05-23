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

func (er ExerciseRepo) CreateExercise(typeId int) error {
	query := `
INSERT INTO exercises (exercise_type_id, created_at)
VALUES ($1, NOW())
RETURNING id
`

	rows, err := er.db.Query(query, typeId)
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
	exercisesMap := make(map[int]*domain.Exercise)

	query := `
SELECT
    e.id AS exercise_id,
    e.created_at AS exercise_created_at,
    et.id AS exercise_type_id,
    et.name AS exercise_type_name,
    et.picture AS exercise_type_picture,
    et.group_id AS exercise_type_group_name,
    s.id AS set_id,
    s.num AS set_num,
    s.weight As set_weigh
FROM exercises e
FULL JOIN sets s ON e.id = s.exercise_id
JOIN exercise_types et ON et.id = e.exercise_type_id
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
		var exerciseType domain.ExerciseType
		var setId *int
		var setNum *int
		var setWeight *int

		err = rows.Scan(
			&exercise.Id,
			&exercise.CreatedAt,
			&exerciseType.Id,
			&exerciseType.Name,
			&exerciseType.Picture,
			&exerciseType.Group,
			&setId,
			&setNum,
			&setWeight,
		)

		if err != nil {
			fmt.Println("error scanning exercise: ", err)
		}

		if _, ok := exercisesMap[exercise.Id]; !ok {
			exercise.Type = &exerciseType
			exercisesMap[exercise.Id] = &exercise
			exercises = append(exercises, &exercise)
		}

		//	exercises[exercise.Id].Sets = append(exercises[exercise.Id].Sets, &set)
	}

	return exercises, nil
}

func (er ExerciseRepo) CreateSet(n string, userId int) *domain.Exercise {
	return nil
}
