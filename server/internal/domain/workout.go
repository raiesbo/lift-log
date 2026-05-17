package domain

import "time"

type Workout struct {
	Id        int         `json:"id"`
	Exercises []*Exercise `json:"exercises"`
	CreateAt  time.Time   `json:"createAt"`
}
