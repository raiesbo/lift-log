package usecases

import (
	"errors"
	"fmt"

	"github.com/raiesbo/lift-log/config"
	"github.com/raiesbo/lift-log/internal/domain"
)

type UserRepository interface {
	Create(name, email, password string) error
	FindById(userId int) (*domain.User, error)
	Delete(userId int) error
}

type UsersService struct {
	userRepo UserRepository
}

// NewUsersService creates a new User Service instance
func NewUsersService(repo UserRepository) *UsersService {
	return &UsersService{
		userRepo: repo,
	}
}

func (us *UsersService) CreateUser(name, email, password string) error {
	if name == "" {
		return errors.New("name is required")
	}

	if password == "" {
		return errors.New("password is required")
	}

	if email == "" {
		return errors.New("email is required")
	}

	// Generate hash from password and use from now on
	hash, err := config.HashPassword(password)
	if err != nil {
		return err
	}

	return us.userRepo.Create(name, email, hash)
}

func (us *UsersService) FindById(userId int) (*domain.User, error) {
	if userId < 1 {
		return nil, fmt.Errorf("invalid user id: %d", userId)
	}

	return us.userRepo.FindById(userId)
}

func (us *UsersService) Delete(userId int) error {
	if userId < 1 {
		return fmt.Errorf("invalid user id: %d", userId)
	}

	return us.userRepo.Delete(userId)
}
