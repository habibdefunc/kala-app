package config

import (
	"crypto/rand"
	"crypto/sha256"
	"encoding/hex"
	"errors"
	"time"

	"github.com/golang-jwt/jwt/v5"
	"github.com/google/uuid"
	"github.com/spf13/viper"
)

type JWTManager struct {
	secret     string
	accessTTL  time.Duration
	refreshTTL time.Duration
}

func NewJWTManager(v *viper.Viper) *JWTManager {
	env := v.GetString("APP_ENV")
	secret := v.GetString("JWT_SECRET")
	if env == "production" && len(secret) < 32 {
		panic("JWT_SECRET must be set and at least 32 characters in production")
	}
	if secret == "" {
		secret = "kala-dev-secret-change-in-production"
	}

	accessMinutes := v.GetInt("JWT_ACCESS_TTL_MINUTES")
	if accessMinutes <= 0 {
		accessMinutes = 30
	}

	refreshDays := v.GetInt("JWT_REFRESH_TTL_DAYS")
	if refreshDays <= 0 {
		refreshDays = 30
	}

	return &JWTManager{
		secret:     secret,
		accessTTL:  time.Duration(accessMinutes) * time.Minute,
		refreshTTL: time.Duration(refreshDays) * 24 * time.Hour,
	}
}

func (j *JWTManager) AccessTTL() time.Duration {
	return j.accessTTL
}

func (j *JWTManager) RefreshTTL() time.Duration {
	return j.refreshTTL
}

func (j *JWTManager) GenerateAccessToken(userID string) (string, error) {
	return j.GenerateAccessTokenWithTTL(userID, j.accessTTL)
}

func (j *JWTManager) GenerateAccessTokenWithTTL(userID string, ttl time.Duration) (string, error) {
	if ttl <= 0 {
		ttl = j.accessTTL
	}
	now := time.Now().UTC()
	claims := jwt.RegisteredClaims{
		ID:        uuid.NewString(),
		Subject:   userID,
		IssuedAt:  jwt.NewNumericDate(now),
		ExpiresAt: jwt.NewNumericDate(now.Add(ttl)),
	}

	token := jwt.NewWithClaims(jwt.SigningMethodHS256, claims)
	return token.SignedString([]byte(j.secret))
}

func (j *JWTManager) ParseAccessToken(tokenString string) (string, error) {
	parsed, err := jwt.ParseWithClaims(
		tokenString,
		&jwt.RegisteredClaims{},
		func(t *jwt.Token) (any, error) {
			if _, ok := t.Method.(*jwt.SigningMethodHMAC); !ok {
				return nil, errors.New("unexpected signing method")
			}
			return []byte(j.secret), nil
		},
	)
	if err != nil || !parsed.Valid {
		return "", errors.New("invalid or expired token")
	}

	claims, ok := parsed.Claims.(*jwt.RegisteredClaims)
	if !ok || claims.Subject == "" {
		return "", errors.New("invalid token claims")
	}

	return claims.Subject, nil
}

func (j *JWTManager) GenerateRefreshToken() (string, error) {
	buf := make([]byte, 32)
	if _, err := rand.Read(buf); err != nil {
		return "", err
	}
	return hex.EncodeToString(buf), nil
}

func (j *JWTManager) HashToken(rawToken string) string {
	sum := sha256.Sum256([]byte(rawToken))
	return hex.EncodeToString(sum[:])
}