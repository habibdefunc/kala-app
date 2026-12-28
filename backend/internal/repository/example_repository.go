package repository

import (
	"context"
	"log/slog"

	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"gorm.io/gorm"
)

type ExampleRepository struct {
	Repository[entity.Example]
	Log *slog.Logger
}

func NewExampleRepository(log *slog.Logger) *ExampleRepository {
	return &ExampleRepository{
		Log: log,
	}
}

func (r *ExampleRepository) Search(ctx context.Context, db *gorm.DB, request *model.SearchExampleRequest) ([]entity.Example, int64, error) {
	var items []entity.Example
	query := db.WithContext(ctx).Scopes(r.filterExample(request))

	if err := query.Offset((request.Page - 1) * request.Size).Limit(request.Size).Order("created_at DESC").Find(&items).Error; err != nil {
		return nil, 0, err
	}

	var total int64
	if err := db.WithContext(ctx).Model(&entity.Example{}).Scopes(r.filterExample(request)).Count(&total).Error; err != nil {
		return nil, 0, err
	}

	return items, total, nil
}

func (r *ExampleRepository) filterExample(request *model.SearchExampleRequest) func(tx *gorm.DB) *gorm.DB {
	return func(tx *gorm.DB) *gorm.DB {
		if request.Name != "" {
			name := "%" + request.Name + "%"
			tx = tx.Where("name LIKE ?", name)
		}
		return tx
	}
}
