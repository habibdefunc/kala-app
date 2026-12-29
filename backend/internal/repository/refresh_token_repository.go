package repository

import (
	"context"
	"log/slog"
	"time"

	"github.com/habibdefunc/kala-app/internal/entity"
	"gorm.io/gorm"
)

type RefreshTokenRepository struct {
	Repository[entity.RefreshToken]
	Log *slog.Logger
}

func NewRefreshTokenRepository(log *slog.Logger) *RefreshTokenRepository {
	return &RefreshTokenRepository{
		Log: log,
	}
}

func (r *RefreshTokenRepository) FindByTokenHash(ctx context.Context, db *gorm.DB, token *entity.RefreshToken, tokenHash string) error {
	return db.WithContext(ctx).Where("token_hash = ?", tokenHash).Take(token).Error
}

func (r *RefreshTokenRepository) RevokeByHash(ctx context.Context, db *gorm.DB, tokenHash string) error {
	now := time.Now().UTC()
	return db.WithContext(ctx).
		Model(&entity.RefreshToken{}).
		Where("token_hash = ? AND revoked_at IS NULL", tokenHash).
		Update("revoked_at", &now).Error
}

func (r *RefreshTokenRepository) RevokeAllByUserID(ctx context.Context, db *gorm.DB, userID string) error {
	now := time.Now().UTC()
	return db.WithContext(ctx).
		Model(&entity.RefreshToken{}).
		Where("user_id = ? AND revoked_at IS NULL", userID).
		Update("revoked_at", &now).Error
}