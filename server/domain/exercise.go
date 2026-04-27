package domain

type Set struct {
	Id     int `json:"id"`
	Num    int
	Weight int
}

// NewSet create a new Repetition struct.
func NewSet(n, w int) *Set {
	return &Set{
		Num:    n,
		Weight: w,
	}
}
