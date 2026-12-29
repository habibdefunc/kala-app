package repository

import (
	"context"
	"log/slog"
	"strings"
	"time"

	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"gorm.io/gorm"
)

type DailyNoteRepository struct {
	Repository[entity.DailyNote]
	Log *slog.Logger
}

func NewDailyNoteRepository(log *slog.Logger) *DailyNoteRepository {
	return &DailyNoteRepository{Log: log}
}

func (r *DailyNoteRepository) FindByUserAndDate(
	ctx context.Context,
	db *gorm.DB,
	note *entity.DailyNote,
	userID string,
	noteDate time.Time,
) error {
	return db.WithContext(ctx).
		Preload("Tags").
		Where("user_id = ? AND note_date = ?", userID, noteDate.Format("2006-01-02")).
		Take(note).Error
}

func (r *DailyNoteRepository) FindByUserAndDateUnscoped(
	ctx context.Context,
	db *gorm.DB,
	note *entity.DailyNote,
	userID string,
	noteDate time.Time,
) error {
	return db.WithContext(ctx).
		Unscoped().
		Where("user_id = ? AND note_date = ?", userID, noteDate.Format("2006-01-02")).
		Take(note).Error
}

func (r *DailyNoteRepository) SaveUnscoped(ctx context.Context, db *gorm.DB, note *entity.DailyNote) error {
	return db.WithContext(ctx).Unscoped().Save(note).Error
}

func (r *DailyNoteRepository) ReplaceNoteTags(
	ctx context.Context,
	db *gorm.DB,
	noteID string,
	tagIDs []string,
) error {
	if err := db.WithContext(ctx).
		Where("daily_note_id = ?", noteID).
		Delete(&entity.DailyNoteTag{}).Error; err != nil {
		return err
	}

	if len(tagIDs) == 0 {
		return nil
	}

	pivots := make([]entity.DailyNoteTag, 0, len(tagIDs))
	for _, tagID := range tagIDs {
		pivots = append(pivots, entity.DailyNoteTag{
			DailyNoteID: noteID,
			TagID:       tagID,
		})
	}
	return db.WithContext(ctx).Create(&pivots).Error
}

func (r *DailyNoteRepository) FindByUserAndMonth(
	ctx context.Context,
	db *gorm.DB,
	userID string,
	startDate time.Time,
	endDate time.Time,
) ([]entity.DailyNote, error) {
	var notes []entity.DailyNote
	err := db.WithContext(ctx).
		Select("id, user_id, note_date, content, mood, is_pinned").
		Where("user_id = ? AND note_date >= ? AND note_date < ?",
			userID,
			startDate.Format("2006-01-02"),
			endDate.Format("2006-01-02"),
		).
		Order("note_date ASC").
		Find(&notes).Error
	return notes, err
}

func (r *DailyNoteRepository) FindActiveDatesByUser(
	ctx context.Context,
	db *gorm.DB,
	userID string,
) ([]time.Time, error) {
	var dates []time.Time
	err := db.WithContext(ctx).
		Model(&entity.DailyNote{}).
		Where("user_id = ? AND TRIM(content) <> ''", userID).
		Order("note_date DESC").
		Pluck("note_date", &dates).Error
	return dates, err
}

func (r *DailyNoteRepository) CountActiveByUser(
	ctx context.Context,
	db *gorm.DB,
	userID string,
) (int64, error) {
	var total int64
	err := db.WithContext(ctx).
		Model(&entity.DailyNote{}).
		Where("user_id = ? AND TRIM(content) <> ''", userID).
		Count(&total).Error
	return total, err
}

func (r *DailyNoteRepository) Search(
	ctx context.Context,
	db *gorm.DB,
	userID string,
	req *model.SearchNotesRequest,
) ([]entity.DailyNote, int64, error) {
	query := db.WithContext(ctx).
		Model(&entity.DailyNote{}).
		Where("daily_notes.user_id = ? AND TRIM(daily_notes.content) <> ''", userID)

	if q := strings.TrimSpace(req.Query); q != "" {
		likePattern := "%" + q + "%"
		query = query.Where("daily_notes.content ILIKE ?", likePattern)
	}

	if req.Pinned != nil {
		query = query.Where("daily_notes.is_pinned = ?", *req.Pinned)
	}

	if mood := strings.TrimSpace(req.Mood); mood != "" {
		query = query.Where("daily_notes.mood = ?", mood)
	}

	if tag := strings.ToLower(strings.TrimSpace(req.Tag)); tag != "" {
		query = query.
			Joins("JOIN daily_note_tags dnt ON dnt.daily_note_id = daily_notes.id").
			Joins("JOIN tags t ON t.id = dnt.tag_id").
			Where("t.user_id = ? AND t.name = ?", userID, tag)
	}

	var total int64
	if err := query.Count(&total).Error; err != nil {
		return nil, 0, err
	}

	var notes []entity.DailyNote
	offset := (req.Page - 1) * req.Size
	err := query.
		Preload("Tags").
		Order("daily_notes.note_date DESC").
		Offset(offset).
		Limit(req.Size).
		Find(&notes).Error

	return notes, total, err
}
