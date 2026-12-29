package repository

import (
	"context"
	"log/slog"
	"strings"

	"github.com/habibdefunc/kala-app/internal/entity"
	"gorm.io/gorm"
)

type UserRepository struct {
	Repository[entity.User]
	Log *slog.Logger
}

func NewUserRepository(log *slog.Logger) *UserRepository {
	return &UserRepository{
		Log: log,
	}
}

func (r *UserRepository) FindByEmail(ctx context.Context, db *gorm.DB, user *entity.User, email string) error {
	normalized := strings.ToLower(strings.TrimSpace(email))
	return db.WithContext(ctx).Where("LOWER(email) = ?", normalized).Take(user).Error
}

func (r *UserRepository) CountByEmail(ctx context.Context, db *gorm.DB, email string) (int64, error) {
	var total int64
	normalized := strings.ToLower(strings.TrimSpace(email))
	err := db.WithContext(ctx).Model(&entity.User{}).Where("LOWER(email) = ?", normalized).Count(&total).Error
	return total, err
}