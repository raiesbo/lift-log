package infrastructure

import (
	"errors"
	"testing"

	"google.golang.org/api/idtoken"

	"github.com/raiesbo/lift-log/internal/usecases"
)

func googlePayload(issuer string, claims map[string]any) *idtoken.Payload {
	return &idtoken.Payload{Issuer: issuer, Subject: "1234567890", Claims: claims}
}

func TestIdentityFromAcceptsBothGoogleIssuers(t *testing.T) {
	for _, issuer := range []string{"accounts.google.com", "https://accounts.google.com"} {
		identity, err := identityFrom(googlePayload(issuer, map[string]any{"email": "a@b.c", "email_verified": true}))
		if err != nil || identity.Email != "a@b.c" || identity.Subject != "1234567890" {
			t.Fatalf("%s: expected an identity, got %+v, %v", issuer, identity, err)
		}
	}
}

// `idtoken` checks signature, audience and expiry. These are the claims it does not.
func TestIdentityFromRefusesWhatIdtokenLeavesUnchecked(t *testing.T) {
	for name, payload := range map[string]*idtoken.Payload{
		"another issuer":     googlePayload("https://evil.example", map[string]any{"email": "a@b.c", "email_verified": true}),
		"unverified email":   googlePayload("accounts.google.com", map[string]any{"email": "a@b.c", "email_verified": false}),
		"verified as string": googlePayload("accounts.google.com", map[string]any{"email": "a@b.c", "email_verified": "true"}),
		"no email":           googlePayload("accounts.google.com", map[string]any{"email_verified": true}),
		"no subject":         {Issuer: "accounts.google.com", Claims: map[string]any{"email": "a@b.c", "email_verified": true}},
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := identityFrom(payload); !errors.Is(err, usecases.ErrInvalidCredential) {
				t.Fatalf("expected ErrInvalidCredential, got %v", err)
			}
		})
	}
}
