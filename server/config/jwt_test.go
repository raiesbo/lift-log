package config

import (
	"strings"
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
)

const testSecret = "test-secret"
const testUserId = "8f14e45f-ceea-467a-9f9c-6b2f1b3a1c77"

func newTestService() *TokenService {
	return NewTokenService(testSecret)
}

func TestCreate_ReturnsNonEmptyString(t *testing.T) {
	token, err := newTestService().Create(testUserId)
	if err != nil {
		t.Fatalf("Create returned an error: %v", err)
	}
	if token == "" {
		t.Fatal("Create returned an empty token")
	}
	if strings.Count(token, ".") != 2 {
		t.Fatalf("expected a three-part JWT, got %q", token)
	}
}

func TestCreate_SubjectIsTheUserId(t *testing.T) {
	ts := newTestService()

	token, err := ts.Create(testUserId)
	if err != nil {
		t.Fatalf("Create returned an error: %v", err)
	}

	userId, err := ts.UserId(token)
	if err != nil {
		t.Fatalf("UserId returned an error: %v", err)
	}
	if userId != testUserId {
		t.Fatalf("expected subject %q, got %q", testUserId, userId)
	}
}

func TestCreate_CarriesNoPersonalData(t *testing.T) {
	token, err := newTestService().Create(testUserId)
	if err != nil {
		t.Fatalf("Create returned an error: %v", err)
	}

	claims := jwt.MapClaims{}
	if _, _, err := jwt.NewParser().ParseUnverified(token, claims); err != nil {
		t.Fatalf("could not parse token: %v", err)
	}

	// A token is readable by anyone holding it, and an email is both mutable and identifying.
	for _, claim := range []string{"user_email", "user_name", "email", "name"} {
		if _, present := claims[claim]; present {
			t.Fatalf("token unexpectedly carries the %q claim", claim)
		}
	}
}

func TestCreate_ExpiresAfterTokenTTL(t *testing.T) {
	token, err := newTestService().Create(testUserId)
	if err != nil {
		t.Fatalf("Create returned an error: %v", err)
	}

	claims := jwt.MapClaims{}
	if _, _, err := jwt.NewParser().ParseUnverified(token, claims); err != nil {
		t.Fatalf("could not parse token: %v", err)
	}

	expiry, err := claims.GetExpirationTime()
	if err != nil {
		t.Fatalf("could not read expiry: %v", err)
	}

	want := time.Now().Add(TokenTTL)
	if delta := expiry.Time.Sub(want); delta > time.Minute || delta < -time.Minute {
		t.Fatalf("expiry %v is not within a minute of %v", expiry.Time, want)
	}
}

func TestUserId_RejectsTamperedToken(t *testing.T) {
	ts := newTestService()

	token, err := ts.Create(testUserId)
	if err != nil {
		t.Fatalf("Create returned an error: %v", err)
	}

	tampered := token[:len(token)-2] + "xy"
	if _, err := ts.UserId(tampered); err == nil {
		t.Fatal("expected a tampered token to be rejected")
	}
}

func TestUserId_RejectsTokenSignedWithAnotherKey(t *testing.T) {
	token, err := NewTokenService("a-different-secret").Create(testUserId)
	if err != nil {
		t.Fatalf("Create returned an error: %v", err)
	}

	if _, err := newTestService().UserId(token); err == nil {
		t.Fatal("expected a token signed with another key to be rejected")
	}
}

func TestUserId_RejectsExpiredToken(t *testing.T) {
	expired := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
		Subject:   testUserId,
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(-time.Hour)),
	})

	token, err := expired.SignedString([]byte(testSecret))
	if err != nil {
		t.Fatalf("could not sign token: %v", err)
	}

	if _, err := newTestService().UserId(token); err == nil {
		t.Fatal("expected an expired token to be rejected")
	}
}

// The classic JWT forgery: re-sign the token with alg "none" and hope the parser obliges.
func TestUserId_RejectsUnsignedToken(t *testing.T) {
	unsigned := jwt.NewWithClaims(jwt.SigningMethodNone, jwt.RegisteredClaims{
		Subject:   testUserId,
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
	})

	token, err := unsigned.SignedString(jwt.UnsafeAllowNoneSignatureType)
	if err != nil {
		t.Fatalf("could not sign token: %v", err)
	}

	if _, err := newTestService().UserId(token); err == nil {
		t.Fatal("expected an unsigned token to be rejected")
	}
}

func TestUserId_RejectsTokenWithNoSubject(t *testing.T) {
	subjectless := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.RegisteredClaims{
		ExpiresAt: jwt.NewNumericDate(time.Now().Add(time.Hour)),
	})

	token, err := subjectless.SignedString([]byte(testSecret))
	if err != nil {
		t.Fatalf("could not sign token: %v", err)
	}

	if _, err := newTestService().UserId(token); err == nil {
		t.Fatal("expected a token with no subject to be rejected")
	}
}

func TestUserId_RejectsMalformedInput(t *testing.T) {
	ts := newTestService()

	for name, input := range map[string]string{
		"empty":       "",
		"garbage":     "not-a-token",
		"two parts":   "aaa.bbb",
		"whitespace":  "   ",
		"bearer left": "Bearer aaa.bbb.ccc",
	} {
		t.Run(name, func(t *testing.T) {
			if _, err := ts.UserId(input); err == nil {
				t.Fatalf("expected %q to be rejected", input)
			}
		})
	}
}
