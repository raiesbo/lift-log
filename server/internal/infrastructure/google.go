package infrastructure

import (
	"context"
	"log/slog"

	"google.golang.org/api/idtoken"

	"github.com/raiesbo/lift-log/internal/usecases"
)

// A Google ID token is about 1KB; anything far larger is not one, and is refused before parsing.
const maxCredentialLength = 4096

var googleIssuers = map[string]bool{"accounts.google.com": true, "https://accounts.google.com": true}

// GoogleTokenVerifier checks a Sign in with Google credential locally, against Google's published
// keys (fetched once and cached), so a sign-in costs no call to Google per request.
type GoogleTokenVerifier struct {
	validator *idtoken.Validator
	clientId  string
}

func NewGoogleTokenVerifier(ctx context.Context, clientId string) (*GoogleTokenVerifier, error) {
	validator, err := idtoken.NewValidator(ctx)
	if err != nil {
		return nil, err
	}
	return &GoogleTokenVerifier{validator: validator, clientId: clientId}, nil
}

// Verify adds what `idtoken` leaves to the caller. It checks the signature, the expiry and the
// audience — this app's client id, so a token minted for any other app is refused — but **not the
// issuer**, and not whether Google has verified the email the allowlist is keyed on.
func (g *GoogleTokenVerifier) Verify(ctx context.Context, credential string) (usecases.GoogleIdentity, error) {
	if len(credential) > maxCredentialLength {
		return usecases.GoogleIdentity{}, usecases.ErrInvalidCredential
	}

	payload, err := g.validator.Validate(ctx, credential, g.clientId)
	if err != nil {
		// A failure to fetch Google's keys lands here too. It is logged so an outage is visible,
		// and answered as a refusal: a 401 retried later is the honest outcome for the client.
		slog.Warn("google credential refused", "error", err)
		return usecases.GoogleIdentity{}, usecases.ErrInvalidCredential
	}

	return identityFrom(payload)
}

// identityFrom holds the checks `idtoken` leaves out, apart from the network, so they can be tested.
func identityFrom(payload *idtoken.Payload) (usecases.GoogleIdentity, error) {
	if !googleIssuers[payload.Issuer] {
		return usecases.GoogleIdentity{}, usecases.ErrInvalidCredential
	}

	// The allowlist is keyed on the email, so an address Google has not verified is no identity at all.
	email, _ := payload.Claims["email"].(string)
	verified, _ := payload.Claims["email_verified"].(bool)
	if payload.Subject == "" || email == "" || !verified {
		return usecases.GoogleIdentity{}, usecases.ErrInvalidCredential
	}

	return usecases.GoogleIdentity{Subject: payload.Subject, Email: email}, nil
}
