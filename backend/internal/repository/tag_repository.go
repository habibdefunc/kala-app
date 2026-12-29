package repository

import (
	"context"
	"log/slog"

	"github.com/google/uuid"
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type TagRepository struct {
	Repository[entity.Tag]
	Log *slog.Logger
}

func NewTagRepository(log *slog.Logger) *TagRepository {
	return &TagRepository{Log: log}
}

func (r *TagRepository) FindOrCreateByNames(
	ctx context.Context,
	db *gorm.DB,
	userID string,
	names []string,
) ([]entity.Tag, error) {
	if len(names) == 0 {
		return []entity.Tag{}, nil
	}

	toInsert := make([]entity.Tag, 0, len(names))
	for _, name := range names {
		toInsert = append(toInsert, entity.Tag{
			ID:     uuid.NewString(),
			UserID: userID,
			Name:   name,
		})
	}

	if err := db.WithContext(ctx).
		Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "user_id"}, {Name: "name"}},
			DoNothing: true,
		}).
		Create(&toInsert).Error; err != nil {
		return nil, err
	}

	var tags []entity.Tag
	err := db.WithContext(ctx).
		Where("user_id = ? AND name IN ?", userID, names).
		Order("name ASC").
		Find(&tags).Error
	return tags, err
}

func (r *TagRepository) FindAllWithCountByUser(
	ctx context.Context,
	db *gorm.DB,
	userID string,
) ([]model.TagResponse, error) {
	var rows []model.TagResponse
	err := db.WithContext(ctx).
		Table("tags t").
		Select("t.id, t.name, COUNT(dn.id) AS note_count").
		Joins("JOIN daily_note_tags dnt ON dnt.tag_id = t.id").
		Joins("JOIN daily_notes dn ON dn.id = dnt.daily_note_id AND dn.deleted_at IS NULL").
		Where("t.user_id = ?", userID).
		Group("t.id, t.name").
		Having("COUNT(dn.id) > 0").
		Order("note_count DESC, t.name ASC").
		Scan(&rows).Error
	if rows == nil {
		rows = []model.TagResponse{}
	}
	return rows, err
}
