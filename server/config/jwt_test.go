package config

import (
	"testing"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/raiesbo/lift-log/internal/domain"
)

func TestCreateToken_ReturnsNonEmptyString(t *testing.T) {
	user := domain.User{Id: 1, Name: "Alice"}
	token, err := CreateToken(user)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if token == "" {
		t.Fatal("expected non-empty token string")
	}
}

func TestCreateToken_ContainsExpectedClaims(t *testing.T) {
	user := domain.User{Id: 42, Name: "Bob"}
	tokenString, err := CreateToken(user)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (any, error) {
		return tmpKey, nil
	})
	if err != nil {
		t.Fatalf("failed to parse token: %v", err)
	}

	claims, ok := token.Claims.(jwt.MapClaims)
	if !ok {
		t.Fatal("expected MapClaims")
	}

	if int(claims["user_id"].(float64)) != user.Id {
		t.Errorf("user_id: got %v, want %v", claims["user_id"], user.Id)
	}
	if claims["user_name"] != user.Name {
		t.Errorf("user_name: got %v, want %v", claims["user_name"], user.Name)
	}
}

func TestCreateToken_ExpiryIsApprox24Hours(t *testing.T) {
	user := domain.User{Id: 1, Name: "Alice"}
	tokenString, err := CreateToken(user)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}

	token, _ := jwt.Parse(tokenString, func(token *jwt.Token) (any, error) {
		return tmpKey, nil
	})
	claims := token.Claims.(jwt.MapClaims)

	exp := int64(claims["exp"].(float64))
	expectedExp := time.Now().Add(24 * time.Hour).Unix()

	diff := exp - expectedExp
	if diff < -5 || diff > 5 {
		t.Errorf("expiry differs by more than 5 seconds: got diff %d", diff)
	}
}

func TestValidateToken_ValidToken(t *testing.T) {
	user := domain.User{Id: 1, Name: "Alice"}
	tokenString, err := CreateToken(user)
	if err != nil {
		t.Fatalf("unexpected error creating token: %v", err)
	}

	if !ValidateToken(tokenString) {
		t.Error("expected valid token to pass validation")
	}
}

func TestValidateToken_TamperedToken(t *testing.T) {
	user := domain.User{Id: 1, Name: "Alice"}
	tokenString, _ := CreateToken(user)

	// Corrupt the signature
	tampered := tokenString + "tampered"
	if ValidateToken(tampered) {
		t.Error("expected tampered token to fail validation")
	}
}

func TestValidateToken_EmptyString(t *testing.T) {
	if ValidateToken("") {
		t.Error("expected empty string to fail validation")
	}
}

func TestValidateToken_RandomGarbage(t *testing.T) {
	if ValidateToken("not.a.jwt") {
		t.Error("expected garbage string to fail validation")
	}
}

func TestValidateToken_ExpiredToken(t *testing.T) {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": 1,
		"exp":     time.Now().Add(-time.Hour).Unix(), // 1 hour in the past
	})
	tokenString, err := token.SignedString(tmpKey)
	if err != nil {
		t.Fatalf("failed to sign expired token: %v", err)
	}

	if ValidateToken(tokenString) {
		t.Error("expected expired token to fail validation")
	}
}

func TestValidateToken_WrongKey(t *testing.T) {
	wrongKey := []byte("wrong_key")
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id": 1,
		"exp":     time.Now().Add(time.Hour).Unix(),
	})
	tokenString, err := token.SignedString(wrongKey)
	if err != nil {
		t.Fatalf("failed to sign token with wrong key: %v", err)
	}

	if ValidateToken(tokenString) {
		t.Error("expected token signed with wrong key to fail validation")
	}
}

// --> GetTokenClaims

func TestGetTokenClaims_ValidToken(t *testing.T) {
	user := domain.User{Id: 42, Name: "Alice", Email: "alice@example.com"}
	tokenString, err := CreateToken(user)
	if err != nil {
		t.Fatalf("unexpected error creating token: %v", err)
	}

	result, err := GetTokenClaims(tokenString)
	if err != nil {
		t.Fatalf("unexpected error: %v", err)
	}
	if result == nil {
		t.Fatal("expected non-nil user")
	}
	if result.Id != user.Id {
		t.Errorf("Id: got %d, want %d", result.Id, user.Id)
	}
	if result.Name != user.Name {
		t.Errorf("Name: got %q, want %q", result.Name, user.Name)
	}
	if result.Email != user.Email {
		t.Errorf("Email: got %q, want %q", result.Email, user.Email)
	}
}

func TestGetTokenClaims_InvalidToken(t *testing.T) {
	_, err := GetTokenClaims("not.a.valid.token")
	if err == nil {
		t.Error("expected error for invalid token, got nil")
	}
}

func TestGetTokenClaims_EmptyToken(t *testing.T) {
	_, err := GetTokenClaims("")
	if err == nil {
		t.Error("expected error for empty token, got nil")
	}
}

func TestGetTokenClaims_ExpiredToken(t *testing.T) {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id":    float64(1),
		"user_name":  "Alice",
		"user_email": "alice@example.com",
		"exp":        time.Now().Add(-time.Hour).Unix(),
	})
	tokenString, err := token.SignedString(tmpKey)
	if err != nil {
		t.Fatalf("failed to sign token: %v", err)
	}

	_, err = GetTokenClaims(tokenString)
	if err == nil {
		t.Error("expected error for expired token, got nil")
	}
}

func TestGetTokenClaims_TamperedToken(t *testing.T) {
	user := domain.User{Id: 1, Name: "Alice", Email: "alice@example.com"}
	tokenString, _ := CreateToken(user)

	_, err := GetTokenClaims(tokenString + "tampered")
	if err == nil {
		t.Error("expected error for tampered token, got nil")
	}
}

func TestGetTokenClaims_MissingClaims(t *testing.T) {
	// Token with no user fields at all
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"exp": time.Now().Add(time.Hour).Unix(),
	})
	tokenString, err := token.SignedString(tmpKey)
	if err != nil {
		t.Fatalf("failed to sign token: %v", err)
	}

	_, err = GetTokenClaims(tokenString)
	if err == nil {
		t.Error("expected error for token with missing claims, got nil")
	}
}

func TestGetTokenClaims_WrongKey(t *testing.T) {
	token := jwt.NewWithClaims(jwt.SigningMethodHS256, jwt.MapClaims{
		"user_id":    float64(1),
		"user_name":  "Alice",
		"user_email": "alice@example.com",
		"exp":        time.Now().Add(time.Hour).Unix(),
	})
	tokenString, err := token.SignedString([]byte("wrong_key"))
	if err != nil {
		t.Fatalf("failed to sign token: %v", err)
	}

	_, err = GetTokenClaims(tokenString)
	if err == nil {
		t.Error("expected error for token signed with wrong key, got nil")
	}
}
