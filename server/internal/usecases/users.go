package usecases

import (
	"context"
	"strings"

	"github.com/raiesbo/lift-log/internal/domain"
)

// GoogleIdentity is what a verified Google ID token establishes about its holder.
type GoogleIdentity struct {
	Subject string
	Email   string
}

type GoogleVerifier interface {
	// Verify returns ErrInvalidCredential for any token that is not a valid, unexpired Google ID
	// token issued to this app for a verified email address.
	Verify(ctx context.Context, credential string) (GoogleIdentity, error)
}

// Allowlist is who may sync. It lives in the datastore, edited from the Google Cloud console or
// `cmd/allowlist`, so granting and revoking access never needs a deploy.
type Allowlist interface {
	Allows(ctx context.Context, email string) (bool, error)
}

type UserRepository interface {
	// FindOrCreateByGoogleSubject keys an account by Google's stable subject, not the email, which
	// a Google account can change. A new account gets a fresh id of its own.
	FindOrCreateByGoogleSubject(ctx context.Context, subject, email string) (*domain.User, error)
	FindById(ctx context.Context, userId string) (*domain.User, error)
	// Delete removes the account and everything synced to it.
	Delete(ctx context.Context, userId string) error
}

type UsersService struct {
	verifier  GoogleVerifier
	allowlist Allowlist
	userRepo  UserRepository
}

func NewUsersService(verifier GoogleVerifier, allowlist Allowlist, repo UserRepository) *UsersService {
	return &UsersService{verifier: verifier, allowlist: allowlist, userRepo: repo}
}

// SignIn checks the allowlist **before** anything is written, so an uninvited account leaves no
// trace: there is no sign-up, and a stranger signing in costs two reads and nothing else.
func (us *UsersService) SignIn(ctx context.Context, credential string) (*domain.User, error) {
	if strings.TrimSpace(credential) == "" {
		return nil, invalid("a Google credential is required")
	}

	identity, err := us.verifier.Verify(ctx, credential)
	if err != nil {
		return nil, err
	}

	if err := us.requireAllowed(ctx, identity.Email); err != nil {
		return nil, err
	}

	return us.userRepo.FindOrCreateByGoogleSubject(ctx, identity.Subject, NormalizeEmail(identity.Email))
}

// Authorize runs on every authenticated request. Checking the allowlist here and not only at
// sign-in is what makes revoking someone take effect on their next request rather than when
// their 30-day token runs out.
func (us *UsersService) Authorize(ctx context.Context, userId string) (*domain.User, error) {
	if userId == "" {
		return nil, ErrNotFound
	}

	user, err := us.userRepo.FindById(ctx, userId)
	if err != nil {
		return nil, err
	}

	if err := us.requireAllowed(ctx, user.Email); err != nil {
		return nil, err
	}

	return user, nil
}

func (us *UsersService) Delete(ctx context.Context, userId string) error {
	if userId == "" {
		return invalid("user id is required")
	}
	return us.userRepo.Delete(ctx, userId)
}

func (us *UsersService) requireAllowed(ctx context.Context, email string) error {
	email = NormalizeEmail(email)
	if email == "" {
		return ErrNotAllowed
	}

	allowed, err := us.allowlist.Allows(ctx, email)
	if err != nil {
		return err
	}
	if !allowed {
		return ErrNotAllowed
	}
	return nil
}

// NormalizeEmail is the allowlist's key: the same address typed with different case must match.
func NormalizeEmail(email string) string {
	return strings.ToLower(strings.TrimSpace(email))
}
