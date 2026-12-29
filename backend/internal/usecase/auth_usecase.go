package usecase

import (
	"context"
	"errors"
	"log/slog"
	"strings"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/habibdefunc/kala-app/internal/model/converter"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type UserRepository interface {
	Create(ctx context.Context, db *gorm.DB, user *entity.User) error
	FindByEmail(ctx context.Context, db *gorm.DB, user *entity.User, email string) error
	CountByEmail(ctx context.Context, db *gorm.DB, email string) (int64, error)
}

type RefreshTokenRepository interface {
	Create(ctx context.Context, db *gorm.DB, token *entity.RefreshToken) error
	FindByTokenHash(ctx context.Context, db *gorm.DB, token *entity.RefreshToken, tokenHash string) error
	RevokeByHash(ctx context.Context, db *gorm.DB, tokenHash string) error
	RevokeAllByUserID(ctx context.Context, db *gorm.DB, userID string) error
}

type TokenManager interface {
	GenerateAccessToken(userID string) (string, error)
	GenerateAccessTokenWithTTL(userID string, ttl time.Duration) (string, error)
	GenerateRefreshToken() (string, error)
	HashToken(rawToken string) string
	AccessTTL() time.Duration
	RefreshTTL() time.Duration
}

type AuthUseCase struct {
	DB               *gorm.DB
	Log              *slog.Logger
	Validate         *validator.Validate
	UserRepo         UserRepository
	RefreshTokenRepo RefreshTokenRepository
	TokenManager     TokenManager
}

func NewAuthUseCase(
	db *gorm.DB,
	log *slog.Logger,
	validate *validator.Validate,
	userRepo UserRepository,
	refreshTokenRepo RefreshTokenRepository,
	tokenManager TokenManager,
) *AuthUseCase {
	return &AuthUseCase{
		DB:               db,
		Log:              log,
		Validate:         validate,
		UserRepo:         userRepo,
		RefreshTokenRepo: refreshTokenRepo,
		TokenManager:     tokenManager,
	}
}

func (u *AuthUseCase) Register(ctx context.Context, req *model.RegisterRequest) (*model.AuthResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid register request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))
	name := strings.TrimSpace(req.Name)
	timezone := strings.TrimSpace(req.Timezone)
	if timezone == "" {
		timezone = "Asia/Jakarta"
	} else if _, err := time.LoadLocation(timezone); err != nil {
		u.Log.WarnContext(ctx, "invalid timezone in register request", slog.String("timezone", timezone))
		return nil, model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	count, err := u.UserRepo.CountByEmail(ctx, tx, email)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to check email existence", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}
	if count > 0 {
		return nil, model.ErrConflict
	}

	hashBytes, err := bcrypt.GenerateFromPassword([]byte(req.Password), bcrypt.DefaultCost)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to hash password", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	user := &entity.User{
		ID:              uuid.NewString(),
		Name:            name,
		Email:           email,
		PasswordHash:    string(hashBytes),
		ThemePreference: "light",
		Timezone:        timezone,
	}

	if err := u.UserRepo.Create(ctx, tx, user); err != nil {
		u.Log.ErrorContext(ctx, "failed to create user", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	accessToken, err := u.TokenManager.GenerateAccessToken(user.ID)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to generate access token", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	rawRefreshToken, err := u.TokenManager.GenerateRefreshToken()
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to generate refresh token", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	refreshEntity := &entity.RefreshToken{
		ID:        uuid.NewString(),
		UserID:    user.ID,
		TokenHash: u.TokenManager.HashToken(rawRefreshToken),
		ExpiresAt: time.Now().UTC().Add(u.TokenManager.RefreshTTL()),
	}

	if err := u.RefreshTokenRepo.Create(ctx, tx, refreshEntity); err != nil {
		u.Log.ErrorContext(ctx, "failed to save refresh token", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit register transaction", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return &model.AuthResponse{
		User:         converter.UserToResponse(user),
		AccessToken:  accessToken,
		RefreshToken: rawRefreshToken,
		ExpiresIn:    int64(u.TokenManager.AccessTTL().Seconds()),
	}, nil
}

func (u *AuthUseCase) Login(ctx context.Context, req *model.LoginRequest) (*model.AuthResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid login request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	email := strings.ToLower(strings.TrimSpace(req.Email))

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	user := new(entity.User)
	if err := u.UserRepo.FindByEmail(ctx, tx, user, email); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrUnauthorized
		}
		u.Log.ErrorContext(ctx, "failed to find user by email", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.Password)); err != nil {
		return nil, model.ErrUnauthorized
	}

	accessTTL := u.TokenManager.AccessTTL()
	if req.RememberMe {
		accessTTL = u.TokenManager.RefreshTTL()
	}

	accessToken, err := u.TokenManager.GenerateAccessTokenWithTTL(user.ID, accessTTL)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to generate access token", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	rawRefreshToken, err := u.TokenManager.GenerateRefreshToken()
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to generate refresh token", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	refreshEntity := &entity.RefreshToken{
		ID:        uuid.NewString(),
		UserID:    user.ID,
		TokenHash: u.TokenManager.HashToken(rawRefreshToken),
		ExpiresAt: time.Now().UTC().Add(u.TokenManager.RefreshTTL()),
	}

	if err := u.RefreshTokenRepo.Create(ctx, tx, refreshEntity); err != nil {
		u.Log.ErrorContext(ctx, "failed to save refresh token", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit login transaction", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return &model.AuthResponse{
		User:         converter.UserToResponse(user),
		AccessToken:  accessToken,
		RefreshToken: rawRefreshToken,
		ExpiresIn:    int64(accessTTL.Seconds()),
	}, nil
}

func (u *AuthUseCase) Logout(ctx context.Context, req *model.LogoutRequest) error {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid logout request", slog.Any("error", err))
		return model.ErrBadRequest
	}

	tokenHash := u.TokenManager.HashToken(strings.TrimSpace(req.RefreshToken))
	if err := u.RefreshTokenRepo.RevokeByHash(ctx, u.DB, tokenHash); err != nil {
		u.Log.ErrorContext(ctx, "failed to revoke refresh token on logout", slog.Any("error", err))
		return model.ErrInternalServer
	}

	return nil
}