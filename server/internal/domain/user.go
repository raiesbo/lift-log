package domain

type User struct {
	Id       int    `json:"id"`
	Name     string `json:"name"`
	Email    string `json:"email"`
	Password string
}

func NewUser(id int, name, email string, password *string) *User {
	userPassword := ""

	if password != nil {
		userPassword = *password
	}

	return &User{
		Id:       id,
		Name:     name,
		Email:    email,
		Password: userPassword,
	}
}
