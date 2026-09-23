package usecases

import (
	"context"
	"errors"
	"strings"
	"sync"
	"unicode/utf8"

	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/domain"
)

const minPasswordLength = 10

// bcrypt refuses input longer than this, so an unbounded passphrase from a password manager
// would otherwise reach HashPassword and come back as an unexplained 500.
const maxPasswordBytes = 72

// dummyHash is compared against on an unknown address, so a miss costs the same bcrypt round as
// a wrong password and response time can't reveal which addresses have accounts.
var dummyHash = sync.OnceValue(func() string {
	hash, _ := config.HashPassword("not-a-real-password")
	return hash
})

type UserRepository interface {
	Create(ctx context.Context, email, emailNorm, passwordHash string) (*domain.User, error)
	FindById(ctx context.Context, userId string) (*domain.User, error)
	FindByEmailNorm(ctx context.Context, emailNorm string) (*domain.User, error)
	Delete(ctx context.Context, userId string) error
}

type UsersService struct {
	userRepo UserRepository
}

func NewUsersService(repo UserRepository) *UsersService {
	return &UsersService{userRepo: repo}
}

func (us *UsersService) Register(ctx context.Context, email, password string) (*domain.User, error) {
	email = strings.TrimSpace(email)

	if err := validateEmail(email); err != nil {
		return nil, err
	}
	if utf8.RuneCountInString(password) < minPasswordLength {
		return nil, invalid("password must be at least 10 characters")
	}
	if len(password) > maxPasswordBytes {
		return nil, invalid("password must be at most 72 bytes")
	}

	hash, err := config.HashPassword(password)
	if err != nil {
		return nil, err
	}

	return us.userRepo.Create(ctx, email, normalizeEmail(email), hash)
}

// Authenticate returns ErrInvalidCredentials for both an unknown address and a wrong password,
// so the endpoint can't be used to discover which addresses have accounts.
func (us *UsersService) Authenticate(ctx context.Context, email, password string) (*domain.User, error) {
	user, err := us.userRepo.FindByEmailNorm(ctx, normalizeEmail(email))
	if err != nil {
		if errors.Is(err, ErrNotFound) {
			config.ValidatePassword(dummyHash(), password)
			return nil, ErrInvalidCredentials
		}
		return nil, err
	}

	if !config.ValidatePassword(user.PasswordHash, password) {
		return nil, ErrInvalidCredentials
	}

	return user, nil
}

func (us *UsersService) FindById(ctx context.Context, userId string) (*domain.User, error) {
	if userId == "" {
		return nil, invalid("user id is required")
	}
	return us.userRepo.FindById(ctx, userId)
}

func (us *UsersService) Delete(ctx context.Context, userId string) error {
	if userId == "" {
		return invalid("user id is required")
	}
	return us.userRepo.Delete(ctx, userId)
}

func normalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}

func validateEmail(email string) error {
	at := strings.Index(email, "@")
	if at < 1 || at == len(email)-1 || strings.ContainsAny(email, " \t\r\n") {
		return invalid("a valid email address is required")
	}
	return nil
}
