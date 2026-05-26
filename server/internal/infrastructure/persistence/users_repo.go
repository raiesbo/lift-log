package persistence

import (
	"database/sql"
	"log"

	"github.com/raiesbo/lift-log/internal/domain"
)

type UsersRepo struct {
	db *sql.DB
}

func NewUsersRepo() *UsersRepo {
	dbConnectionString := "postgres://postgres:postgres@localhost/postgres?sslmode=disable"

	db, err := sql.Open("postgres", dbConnectionString)
	if err != nil {
		log.Fatalf("failed to open DB connection: %v", err)
	}

	return &UsersRepo{
		db: db,
	}
}

func (ur UsersRepo) Create(name, email, password string) error {
	query := `
INSERT INTO users (name, email, password)
VALUES ($1, $2, $3)
`

	_, err := ur.db.Exec(query, name, email, password)
	return err
}

func (ur UsersRepo) FindById(id int) (*domain.User, error) {
	var user domain.User

	query := `
SELECT id, name, email, password
FROM users
WHERE id = $1
`

	err := ur.db.QueryRow(query, id).Scan(&user.Id, &user.Name, &user.Email, &user.Password)
	if err != nil {
		return nil, err
	}

	return &user, err
}

func (ur UsersRepo) Delete(id int) error {
	query := `
DELETE FROM users
WHERE id = $1
`

	_, err := ur.db.Exec(query, id)
	return err
}
