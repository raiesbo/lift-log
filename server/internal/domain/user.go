package domain

import "time"

type User struct {
	Id        string    `json:"id"`
	Email     string    `json:"email"`
	CreatedAt time.Time `json:"createdAt"`
	// Never leaves the process: the zero-value tag keeps it out of every API response.
	PasswordHash string `json:"-"`
}
