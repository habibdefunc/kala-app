package usecase

import (
	"context"
	"errors"
	"log/slog"
	"regexp"
	"strings"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/habibdefunc/kala-app/internal/model/converter"
	"gorm.io/gorm"
)

var hashtagRegex = regexp.MustCompile(`#([a-zA-Z0-9_-]{1,50})`)

type DailyNoteRepository interface {
	Create(ctx context.Context, db *gorm.DB, note *entity.DailyNote) error
	Delete(ctx context.Context, db *gorm.DB, note *entity.DailyNote) error
	FindByUserAndDate(ctx context.Context, db *gorm.DB, note *entity.DailyNote, userID string, noteDate time.Time) error
	FindByUserAndDateUnscoped(ctx context.Context, db *gorm.DB, note *entity.DailyNote, userID string, noteDate time.Time) error
	SaveUnscoped(ctx context.Context, db *gorm.DB, note *entity.DailyNote) error
	ReplaceNoteTags(ctx context.Context, db *gorm.DB, noteID string, tagIDs []string) error
	FindByUserAndMonth(ctx context.Context, db *gorm.DB, userID string, startDate time.Time, endDate time.Time) ([]entity.DailyNote, error)
	FindActiveDatesByUser(ctx context.Context, db *gorm.DB, userID string) ([]time.Time, error)
	Search(ctx context.Context, db *gorm.DB, userID string, req *model.SearchNotesRequest) ([]entity.DailyNote, int64, error)
}

type TagRepository interface {
	FindOrCreateByNames(ctx context.Context, db *gorm.DB, userID string, names []string) ([]entity.Tag, error)
	FindAllWithCountByUser(ctx context.Context, db *gorm.DB, userID string) ([]model.TagResponse, error)
}

type NoteUserRepository interface {
	FindById(ctx context.Context, db *gorm.DB, user *entity.User, id any) error
}

type NoteUseCase struct {
	DB       *gorm.DB
	Log      *slog.Logger
	Validate *validator.Validate
	NoteRepo DailyNoteRepository
	TagRepo  TagRepository
	UserRepo NoteUserRepository
}

func NewNoteUseCase(
	db *gorm.DB,
	log *slog.Logger,
	validate *validator.Validate,
	noteRepo DailyNoteRepository,
	tagRepo TagRepository,
	userRepo NoteUserRepository,
) *NoteUseCase {
	return &NoteUseCase{
		DB:       db,
		Log:      log,
		Validate: validate,
		NoteRepo: noteRepo,
		TagRepo:  tagRepo,
		UserRepo: userRepo,
	}
}

func (u *NoteUseCase) GetByDate(ctx context.Context, userID string, dateStr string) (*model.DailyNoteResponse, error) {
	parsedDate, err := parseNoteDate(dateStr)
	if err != nil {
		return nil, model.ErrBadRequest
	}

	note := new(entity.DailyNote)
	if err := u.NoteRepo.FindByUserAndDate(ctx, u.DB, note, userID, parsedDate); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return converter.EmptyDailyNoteResponse(dateStr), nil
		}
		u.Log.ErrorContext(ctx, "failed to get daily note", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return converter.DailyNoteToResponse(note), nil
}

func (u *NoteUseCase) UpsertByDate(
	ctx context.Context,
	userID string,
	dateStr string,
	req *model.UpsertDailyNoteRequest,
) (*model.UpsertDailyNoteResponse, error) {
	parsedDate, err := parseNoteDate(dateStr)
	if err != nil {
		return nil, model.ErrBadRequest
	}

	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid upsert note request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	note := new(entity.DailyNote)
	err = u.NoteRepo.FindByUserAndDateUnscoped(ctx, tx, note, userID, parsedDate)
	if err != nil && !errors.Is(err, gorm.ErrRecordNotFound) {
		u.Log.ErrorContext(ctx, "failed to lookup daily note", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if errors.Is(err, gorm.ErrRecordNotFound) {
		note = &entity.DailyNote{
			ID:       uuid.NewString(),
			UserID:   userID,
			NoteDate: parsedDate,
			Content:  req.Content,
			Mood:     req.Mood,
			IsPinned: req.IsPinned,
		}
		if err := u.NoteRepo.Create(ctx, tx, note); err != nil {
			u.Log.ErrorContext(ctx, "failed to create daily note", slog.Any("error", err))
			return nil, model.ErrInternalServer
		}
	} else {
		note.Content = req.Content
		note.Mood = req.Mood
		note.IsPinned = req.IsPinned
		note.DeletedAt = gorm.DeletedAt{}
		if err := u.NoteRepo.SaveUnscoped(ctx, tx, note); err != nil {
			u.Log.ErrorContext(ctx, "failed to update daily note", slog.Any("error", err))
			return nil, model.ErrInternalServer
		}
	}

	tagNames := extractHashtags(req.Content)
	tags, err := u.TagRepo.FindOrCreateByNames(ctx, tx, userID, tagNames)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to upsert tags", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	tagIDs := make([]string, 0, len(tags))
	for _, t := range tags {
		tagIDs = append(tagIDs, t.ID)
	}
	if err := u.NoteRepo.ReplaceNoteTags(ctx, tx, note.ID, tagIDs); err != nil {
		u.Log.ErrorContext(ctx, "failed to sync daily note tags", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}
	note.Tags = tags

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit upsert daily note", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	streak, err := u.GetStreak(ctx, userID)
	if err != nil {
		return nil, err
	}

	return &model.UpsertDailyNoteResponse{
		Note:   converter.DailyNoteToResponse(note),
		Streak: streak,
	}, nil
}

func (u *NoteUseCase) DeleteByDate(ctx context.Context, userID string, dateStr string) error {
	parsedDate, err := parseNoteDate(dateStr)
	if err != nil {
		return model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	note := new(entity.DailyNote)
	if err := u.NoteRepo.FindByUserAndDate(ctx, tx, note, userID, parsedDate); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find note for delete", slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := u.NoteRepo.Delete(ctx, tx, note); err != nil {
		u.Log.ErrorContext(ctx, "failed to delete daily note", slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit delete daily note", slog.Any("error", err))
		return model.ErrInternalServer
	}

	return nil
}

func (u *NoteUseCase) GetCalendar(ctx context.Context, userID string, monthStr string) ([]model.CalendarDayResponse, error) {
	startDate, err := time.Parse("2006-01", monthStr)
	if err != nil {
		return nil, model.ErrBadRequest
	}
	endDate := startDate.AddDate(0, 1, 0)

	notes, err := u.NoteRepo.FindByUserAndMonth(ctx, u.DB, userID, startDate, endDate)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to fetch calendar month", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	result := make([]model.CalendarDayResponse, 0, len(notes))
	for _, n := range notes {
		result = append(result, model.CalendarDayResponse{
			NoteDate:   n.NoteDate.Format("2006-01-02"),
			HasContent: strings.TrimSpace(n.Content) != "",
			Mood:       n.Mood,
			IsPinned:   n.IsPinned,
		})
	}

	return result, nil
}

func (u *NoteUseCase) GetStreak(ctx context.Context, userID string) (*model.StreakResponse, error) {
	loc := u.resolveUserLocation(ctx, userID)
	nowLocal := time.Now().In(loc)
	todayKey := nowLocal.Format("2006-01-02")
	yesterdayKey := nowLocal.AddDate(0, 0, -1).Format("2006-01-02")

	dates, err := u.NoteRepo.FindActiveDatesByUser(ctx, u.DB, userID)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to fetch active note dates", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if len(dates) == 0 {
		return &model.StreakResponse{
			CurrentStreak:  0,
			LongestStreak:  0,
			LastActiveDate: nil,
			IsActiveToday:  false,
		}, nil
	}

	// Normalize to unique YYYY-MM-DD strings descending
	dateKeys := make([]string, 0, len(dates))
	seen := make(map[string]struct{}, len(dates))
	for _, dt := range dates {
		key := dt.Format("2006-01-02")
		if _, ok := seen[key]; !ok {
			seen[key] = struct{}{}
			dateKeys = append(dateKeys, key)
		}
	}

	lastActive := dateKeys[0]
	isActiveToday := lastActive == todayKey

	currentStreak := 0
	if lastActive == todayKey || lastActive == yesterdayKey {
		currentStreak = 1
		prev, _ := time.Parse("2006-01-02", lastActive)
		for i := 1; i < len(dateKeys); i++ {
			curr, _ := time.Parse("2006-01-02", dateKeys[i])
			if prev.AddDate(0, 0, -1).Equal(curr) {
				currentStreak++
				prev = curr
			} else {
				break
			}
		}
	}

	longestStreak := 1
	run := 1
	prev, _ := time.Parse("2006-01-02", dateKeys[0])
	for i := 1; i < len(dateKeys); i++ {
		curr, _ := time.Parse("2006-01-02", dateKeys[i])
		if prev.AddDate(0, 0, -1).Equal(curr) {
			run++
			if run > longestStreak {
				longestStreak = run
			}
		} else {
			run = 1
		}
		prev = curr
	}

	return &model.StreakResponse{
		CurrentStreak:  currentStreak,
		LongestStreak:  longestStreak,
		LastActiveDate: &lastActive,
		IsActiveToday:  isActiveToday,
	}, nil
}

func (u *NoteUseCase) Search(
	ctx context.Context,
	userID string,
	req *model.SearchNotesRequest,
) ([]model.DailyNoteSummaryResponse, int64, error) {
	if req.Page < 1 {
		req.Page = 1
	}
	if req.Size < 1 {
		req.Size = 20
	}
	if req.Size > 50 {
		req.Size = 50
	}

	if req.Mood != "" {
		switch req.Mood {
		case "happy", "neutral", "tired", "stressed", "sad":
		default:
			return nil, 0, model.ErrBadRequest
		}
	}

	notes, total, err := u.NoteRepo.Search(ctx, u.DB, userID, req)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to search notes", slog.Any("error", err))
		return nil, 0, model.ErrInternalServer
	}

	responses := make([]model.DailyNoteSummaryResponse, 0, len(notes))
	for i := range notes {
		responses = append(responses, converter.DailyNoteToSummaryResponse(&notes[i]))
	}

	return responses, total, nil
}

func (u *NoteUseCase) ListTags(ctx context.Context, userID string) ([]model.TagResponse, error) {
	tags, err := u.TagRepo.FindAllWithCountByUser(ctx, u.DB, userID)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to list tags", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}
	return tags, nil
}

func (u *NoteUseCase) resolveUserLocation(ctx context.Context, userID string) *time.Location {
	user := new(entity.User)
	if err := u.UserRepo.FindById(ctx, u.DB, user, userID); err == nil && user.Timezone != "" {
		if loc, locErr := time.LoadLocation(user.Timezone); locErr == nil {
			return loc
		}
	}
	loc, err := time.LoadLocation("Asia/Jakarta")
	if err != nil {
		return time.UTC
	}
	return loc
}

func parseNoteDate(dateStr string) (time.Time, error) {
	return time.Parse("2006-01-02", strings.TrimSpace(dateStr))
}

func extractHashtags(content string) []string {
	matches := hashtagRegex.FindAllStringSubmatch(content, -1)
	if len(matches) == 0 {
		return nil
	}

	seen := make(map[string]struct{}, len(matches))
	tags := make([]string, 0, len(matches))
	for _, m := range matches {
		name := strings.ToLower(m[1])
		if _, exists := seen[name]; !exists {
			seen[name] = struct{}{}
			tags = append(tags, name)
		}
	}
	return tags
}
