package persistence

import (
	"context"
	"database/sql"
	"errors"
	"strings"

	"github.com/lib/pq"
	"github.com/raiesbo/lift-log/internal/domain"
	"github.com/raiesbo/lift-log/internal/usecases"
)

type UsersRepo struct {
	db *sql.DB
}

func NewUsersRepo(db *sql.DB) *UsersRepo {
	return &UsersRepo{db: db}
}

func (ur UsersRepo) Create(ctx context.Context, email, emailNorm, passwordHash string) (*domain.User, error) {
	query := `
INSERT INTO users (email, email_norm, password_hash)
VALUES ($1, $2, $3)
RETURNING id, email, created_at
`

	var user domain.User
	err := ur.db.QueryRowContext(ctx, query, email, emailNorm, passwordHash).
		Scan(&user.Id, &user.Email, &user.CreatedAt)
	if err != nil {
		if isUniqueViolation(err) {
			return nil, usecases.ErrEmailTaken
		}
		return nil, err
	}

	return &user, nil
}

func (ur UsersRepo) FindById(ctx context.Context, id string) (*domain.User, error) {
	query := `
SELECT id, email, password_hash, created_at
FROM users
WHERE id = $1
`
	return ur.queryOne(ctx, query, id)
}

func (ur UsersRepo) FindByEmailNorm(ctx context.Context, emailNorm string) (*domain.User, error) {
	query := `
SELECT id, email, password_hash, created_at
FROM users
WHERE email_norm = $1
`
	return ur.queryOne(ctx, query, emailNorm)
}

func (ur UsersRepo) Delete(ctx context.Context, id string) error {
	result, err := ur.db.ExecContext(ctx, `DELETE FROM users WHERE id = $1`, id)
	if err != nil {
		if isInvalidUUID(err) {
			return usecases.ErrNotFound
		}
		return err
	}

	affected, err := result.RowsAffected()
	if err != nil {
		return err
	}
	if affected == 0 {
		return usecases.ErrNotFound
	}

	return nil
}

func (ur UsersRepo) queryOne(ctx context.Context, query string, arg any) (*domain.User, error) {
	var user domain.User

	err := ur.db.QueryRowContext(ctx, query, arg).
		Scan(&user.Id, &user.Email, &user.PasswordHash, &user.CreatedAt)
	if err != nil {
		if errors.Is(err, sql.ErrNoRows) || isInvalidUUID(err) {
			return nil, usecases.ErrNotFound
		}
		return nil, err
	}

	return &user, nil
}

func isUniqueViolation(err error) bool {
	var pqErr *pq.Error
	return errors.As(err, &pqErr) && pqErr.Code == "23505"
}

// A token or path carrying a well-formed-but-not-a-UUID id makes Postgres reject the cast
// rather than return no rows. That's a miss, not a server fault.
func isInvalidUUID(err error) bool {
	var pqErr *pq.Error
	if errors.As(err, &pqErr) {
		return pqErr.Code == "22P02"
	}
	return strings.Contains(err.Error(), "invalid input syntax for type uuid")
}
