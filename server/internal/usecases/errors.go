package usecases

import "errors"

// Sentinel errors the transport layer maps onto status codes. Anything else is a 500.
var (
	ErrNotFound = errors.New("not found")
	// The Google credential could not be verified: forged, expired, for another app, or unverified email.
	ErrInvalidCredential = errors.New("that Google sign-in couldn't be verified")
	// A real, verified Google account that the allowlist does not name. Access is granted, never requested.
	ErrNotAllowed = errors.New("this account doesn't have sync access")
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
