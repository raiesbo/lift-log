package domain

type ExerciseType struct {
	Id      int           `json:"id"`
	Name    string        `json:"name"`
	Picture string        `json:"picture"`
	Group   ExerciseGroup `json:"group"`
}

func (et *ExerciseType) NewExerciseType(n string, g ExerciseGroup) *ExerciseType {
	return &ExerciseType{
		Name:  n,
		Group: g,
	}
}
