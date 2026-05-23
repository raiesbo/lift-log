package domain

type Set struct {
	Id     int `json:"id"`
	Num    int `json:"num"`
	Weight int `json:"weight"`
}

// NewSet create a new Repetition struct.
func NewSet(n, w int) *Set {
	return &Set{
		Num:    n,
		Weight: w,
	}
}
