package usecases

import "errors"

// Sentinel errors the transport layer maps onto status codes. Anything else is a 500.
var (
	ErrNotFound           = errors.New("not found")
	ErrEmailTaken         = errors.New("that email is already registered")
	ErrInvalidCredentials = errors.New("incorrect email or password")
)

// ValidationError is a caller mistake — always a 400, and its message is safe to show a user.
type ValidationError struct {
	Message string
}

func (e ValidationError) Error() string {
	return e.Message
}

func invalid(message string) error {
	return ValidationError{Message: message}
}
