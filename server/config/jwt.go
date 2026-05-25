package config

import (
	"fmt"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/raiesbo/lift-log/internal/domain"
)

var tmpKey = []byte("tmp_key")

// ValidateToken takes an existing token string and verifies it is still valid
func ValidateToken(tokenString string) bool {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (any, error) {
		return tmpKey, nil
	})

	if err != nil {
		return false
	}

	return token.Valid
}

func CreateToken(user domain.User) (string, error) {
	token := jwt.NewWithClaims(
		jwt.SigningMethodHS256,
		jwt.MapClaims{
			"user_id":    user.Id,
			"user_name":  user.Name,
			"user_email": user.Email,
			"exp":        time.Now().Add(time.Hour * 24).Unix(),
		},
	)

	return token.SignedString(tmpKey)
}

func GetTokenClaims(tokenString string) (*domain.User, error) {
	token, err := jwt.Parse(tokenString, func(token *jwt.Token) (any, error) {
		return tmpKey, nil
	})

	if err != nil {
		return nil, err
	}

	if !token.Valid {
		return nil, fmt.Errorf("invalid token")
	}

	claims := token.Claims.(jwt.MapClaims)

	userName, ok := claims["user_name"].(string)
	if !ok {
		return nil, fmt.Errorf("error while parsing jwt claims: user_name")
	}
	userEmail, ok := claims["user_email"].(string)
	if !ok {
		return nil, fmt.Errorf("error while parsing jwt claims: user_email")
	}
	userId, ok := claims["user_id"].(float64)
	if !ok {
		return nil, fmt.Errorf("error while parsing jwt claims: user_id")
	}

	return domain.NewUser(int(userId), userName, userEmail, nil), nil
}
