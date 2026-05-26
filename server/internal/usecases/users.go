package usecases

import (
	"errors"

	"github.com/raiesbo/lift-log/internal/domain"
)

type UserRepository interface {
	Create(name, email, password string) error
	FindById(id int) (*domain.User, error)
	Delete(id int) error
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

	return us.userRepo.Create(name, email, password)
}

func (us *UsersService) FindById(id int) (*domain.User, error) {
	return us.userRepo.FindById(id)
}

func (us *UsersService) Delete(id int) error {
	return us.userRepo.Delete(id)
}
