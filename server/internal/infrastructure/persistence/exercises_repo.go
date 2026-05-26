package persistence

import (
	"database/sql"
	"log"

	"github.com/raiesbo/lift-log/internal/domain"
)

type ExercisesRepo struct {
	db *sql.DB
}

func NewExerciseRepo() *ExercisesRepo {
	dbConnectionString := "postgres://postgres:postgres@localhost/postgres?sslmode=disable"

	db, err := sql.Open("postgres", dbConnectionString)
	if err != nil {
		log.Fatalf("failed to open DB connection: %v", err)
	}

	return &ExercisesRepo{
		db: db,
	}
}

func (er ExercisesRepo) CreateExercise(typeId int) error {
	query := `
INSERT INTO exercises (exercise_type_id, created_at)
VALUES ($1, NOW())
RETURNING id
`

	if _, err := er.db.Exec(query, typeId); err != nil {
		return err
	}

	return nil
}

func (er ExercisesRepo) GetExercise(id int) (*domain.Exercise, error) {
	exercise := domain.Exercise{}

	query := "SELECT id, created_at FROM exercises WHERE id = $1"

	if err := er.db.QueryRow(query, id).Scan(&exercise.Id, &exercise.CreatedAt); err != nil {
		return nil, err
	}

	return &exercise, nil
}

func (er ExercisesRepo) DeleteExercise(exerciseId int) error {
	query := `DELETE FROM exercises WHERE id = $1`

	if _, err := er.db.Exec(query, exerciseId); err != nil {
		return err
	}

	return nil
}

func (er ExercisesRepo) GetAllExercises() ([]*domain.Exercise, error) {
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
ORDER BY e.id ASC
`

	rows, err := er.db.Query(query)
	if err != nil {
		return nil, err
	}

	defer func() {
		if err = rows.Close(); err != nil {
			panic(err)
		}
	}()

	for rows.Next() {
		var exercise domain.Exercise
		var exerciseType domain.ExerciseType
		var setId *int
		var setNum *int
		var setWeight *int

		if err = rows.Scan(
			&exercise.Id,
			&exercise.CreatedAt,
			&exerciseType.Id,
			&exerciseType.Name,
			&exerciseType.Picture,
			&exerciseType.Group,
			&setId,
			&setNum,
			&setWeight,
		); err != nil {
			return nil, err
		}

		if _, ok := exercisesMap[exercise.Id]; !ok {
			exercise.Type = &exerciseType
			exercisesMap[exercise.Id] = &exercise
			exercises = append(exercises, &exercise)
		}

		if setId != nil {
			exercisesMap[exercise.Id].Sets = append(exercisesMap[exercise.Id].Sets, &domain.Set{
				Id:     *setId,
				Num:    *setNum,
				Weight: *setWeight,
			})
		}
	}

	return exercises, nil
}

func (er ExercisesRepo) CreateSet(exerciseId, num, weight int) error {
	query := `
INSERT INTO sets (exercise_id, num, weight)
values ($1, $2, $3)
`

	if _, err := er.db.Exec(query, exerciseId, num, weight); err != nil {
		return err
	}

	return nil
}

func (er ExercisesRepo) DeleteSet(exerciseId, setId int) error {
	query := `DELETE FROM sets WHERE exercise_id = $1 AND id = $2`

	if _, err := er.db.Exec(query, exerciseId, setId); err != nil {
		return err
	}

	return nil
}
