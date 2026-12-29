package usecase

import (
	"context"
	"errors"
	"log/slog"
	"strings"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/habibdefunc/kala-app/internal/model/converter"
	"golang.org/x/crypto/bcrypt"
	"gorm.io/gorm"
)

type UserProfileRepository interface {
	FindById(ctx context.Context, db *gorm.DB, user *entity.User, id any) error
	Update(ctx context.Context, db *gorm.DB, user *entity.User) error
}

type UserNoteStatsRepository interface {
	CountActiveByUser(ctx context.Context, db *gorm.DB, userID string) (int64, error)
}

type UserStreakProvider interface {
	GetStreak(ctx context.Context, userID string) (*model.StreakResponse, error)
}

type UserRefreshTokenRevoker interface {
	RevokeAllByUserID(ctx context.Context, db *gorm.DB, userID string) error
}

type UserUseCase struct {
	DB               *gorm.DB
	Log              *slog.Logger
	Validate         *validator.Validate
	UserRepo         UserProfileRepository
	NoteStatsRepo    UserNoteStatsRepository
	StreakProvider   UserStreakProvider
	RefreshTokenRepo UserRefreshTokenRevoker
}

func NewUserUseCase(
	db *gorm.DB,
	log *slog.Logger,
	validate *validator.Validate,
	userRepo UserProfileRepository,
	noteStatsRepo UserNoteStatsRepository,
	streakProvider UserStreakProvider,
	refreshTokenRepo UserRefreshTokenRevoker,
) *UserUseCase {
	return &UserUseCase{
		DB:               db,
		Log:              log,
		Validate:         validate,
		UserRepo:         userRepo,
		NoteStatsRepo:    noteStatsRepo,
		StreakProvider:   streakProvider,
		RefreshTokenRepo: refreshTokenRepo,
	}
}

func (u *UserUseCase) GetMe(ctx context.Context, userID string) (*model.UserProfileResponse, error) {
	user := new(entity.User)
	if err := u.UserRepo.FindById(ctx, u.DB, user, userID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find user profile", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	totalNotes, err := u.NoteStatsRepo.CountActiveByUser(ctx, u.DB, userID)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to count user notes", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	streak, err := u.StreakProvider.GetStreak(ctx, userID)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to calculate user streak", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return converter.UserToProfileResponse(user, model.UserStatsResponse{
		TotalNotes:    totalNotes,
		CurrentStreak: streak.CurrentStreak,
		LongestStreak: streak.LongestStreak,
	}), nil
}

func (u *UserUseCase) UpdateProfile(
	ctx context.Context,
	userID string,
	req *model.UpdateProfileRequest,
) (*model.UserResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid update profile request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	name := strings.TrimSpace(req.Name)
	if len([]rune(name)) < 2 {
		return nil, model.ErrBadRequest
	}

	var cleanBio *string
	if req.Bio != nil {
		trimmed := strings.TrimSpace(*req.Bio)
		if trimmed != "" {
			cleanBio = &trimmed
		}
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	user := new(entity.User)
	if err := u.UserRepo.FindById(ctx, tx, user, userID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find user for profile update", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	user.Name = name
	user.Bio = cleanBio

	if err := u.UserRepo.Update(ctx, tx, user); err != nil {
		u.Log.ErrorContext(ctx, "failed to update user profile", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit profile update", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return converter.UserToResponse(user), nil
}

func (u *UserUseCase) UpdatePreferences(
	ctx context.Context,
	userID string,
	req *model.UpdatePreferencesRequest,
) (*model.UserResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid update preferences request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	var cleanTZ *string
	if req.Timezone != nil {
		trimmed := strings.TrimSpace(*req.Timezone)
		if trimmed == "" {
			return nil, model.ErrBadRequest
		}
		if _, err := time.LoadLocation(trimmed); err != nil {
			u.Log.WarnContext(ctx, "invalid timezone in preferences", slog.String("timezone", trimmed))
			return nil, model.ErrBadRequest
		}
		cleanTZ = &trimmed
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	user := new(entity.User)
	if err := u.UserRepo.FindById(ctx, tx, user, userID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find user for preferences update", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if req.ThemePreference != nil {
		user.ThemePreference = *req.ThemePreference
	}
	if cleanTZ != nil {
		user.Timezone = *cleanTZ
	}

	if err := u.UserRepo.Update(ctx, tx, user); err != nil {
		u.Log.ErrorContext(ctx, "failed to update user preferences", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit preferences update", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return converter.UserToResponse(user), nil
}

func (u *UserUseCase) ChangePassword(
	ctx context.Context,
	userID string,
	req *model.ChangePasswordRequest,
) error {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid change password request", slog.Any("error", err))
		return model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	user := new(entity.User)
	if err := u.UserRepo.FindById(ctx, tx, user, userID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find user for password change", slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := bcrypt.CompareHashAndPassword([]byte(user.PasswordHash), []byte(req.CurrentPassword)); err != nil {
		return model.ErrBadRequest
	}

	hashBytes, err := bcrypt.GenerateFromPassword([]byte(req.NewPassword), bcrypt.DefaultCost)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to hash new password", slog.Any("error", err))
		return model.ErrInternalServer
	}

	user.PasswordHash = string(hashBytes)
	if err := u.UserRepo.Update(ctx, tx, user); err != nil {
		u.Log.ErrorContext(ctx, "failed to update user password", slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := u.RefreshTokenRepo.RevokeAllByUserID(ctx, tx, userID); err != nil {
		u.Log.ErrorContext(ctx, "failed to revoke refresh tokens after password change", slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit password change", slog.Any("error", err))
		return model.ErrInternalServer
	}

	return nil
}
