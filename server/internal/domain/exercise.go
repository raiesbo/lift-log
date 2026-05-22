package domain

import "time"

type Exercise struct {
	Id        int           `json:"id"`
	UserId    int           `json:"userId"`
	Type      *ExerciseType `json:"exerciseType"`
	Sets      []*Set        `json:"sets"`
	CreatedAt time.Time     `json:"createdAt"`
}

// NewExercise creates a new workout exercise.
func NewExercise(t *ExerciseType) *Exercise {
	return &Exercise{
		Type:      t,
		Sets:      []*Set{},
		CreatedAt: time.Time{},
	}
}

// AddSet introduces a new repetition entry to the corresponding Set.
func (e *Exercise) AddSet(n int, w int) {
	e.Sets = append(e.Sets, NewSet(n, w))
}
