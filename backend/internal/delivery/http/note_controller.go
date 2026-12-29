package http

import (
	"context"
	"log/slog"
	"math"
	"strconv"
	"strings"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/delivery/http/middleware"
	"github.com/habibdefunc/kala-app/internal/model"
)

type NoteUseCase interface {
	GetByDate(ctx context.Context, userID string, dateStr string) (*model.DailyNoteResponse, error)
	UpsertByDate(ctx context.Context, userID string, dateStr string, req *model.UpsertDailyNoteRequest) (*model.UpsertDailyNoteResponse, error)
	DeleteByDate(ctx context.Context, userID string, dateStr string) error
	GetCalendar(ctx context.Context, userID string, monthStr string) ([]model.CalendarDayResponse, error)
	GetStreak(ctx context.Context, userID string) (*model.StreakResponse, error)
	Search(ctx context.Context, userID string, req *model.SearchNotesRequest) ([]model.DailyNoteSummaryResponse, int64, error)
	ListTags(ctx context.Context, userID string) ([]model.TagResponse, error)
}

type NoteController struct {
	UseCase NoteUseCase
	Log     *slog.Logger
}

func NewNoteController(useCase NoteUseCase, log *slog.Logger) *NoteController {
	return &NoteController{
		UseCase: useCase,
		Log:     log,
	}
}

func getAuthUserID(ctx *fiber.Ctx) (string, error) {
	userID, ok := ctx.Locals(middleware.ContextUserIDKey).(string)
	if !ok || strings.TrimSpace(userID) == "" {
		return "", fiber.ErrUnauthorized
	}
	return userID, nil
}

func (c *NoteController) GetByDate(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	resp, err := c.UseCase.GetByDate(ctx.UserContext(), userID, ctx.Params("date"))
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.DailyNoteResponse]{
		Data: resp,
	})
}

func (c *NoteController) UpsertByDate(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	req := new(model.UpsertDailyNoteRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse upsert note body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.UpsertByDate(ctx.UserContext(), userID, ctx.Params("date"), req)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.UpsertDailyNoteResponse]{
		Data: resp,
	})
}

func (c *NoteController) DeleteByDate(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	if err := c.UseCase.DeleteByDate(ctx.UserContext(), userID, ctx.Params("date")); err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[bool]{
		Data: true,
	})
}

func (c *NoteController) GetCalendar(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	month := strings.TrimSpace(ctx.Query("month"))
	if month == "" {
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.GetCalendar(ctx.UserContext(), userID, month)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[[]model.CalendarDayResponse]{
		Data: resp,
	})
}

func (c *NoteController) GetStreak(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	resp, err := c.UseCase.GetStreak(ctx.UserContext(), userID)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.StreakResponse]{
		Data: resp,
	})
}

func (c *NoteController) Search(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	req := &model.SearchNotesRequest{
		Query: ctx.Query("q", ""),
		Tag:   ctx.Query("tag", ""),
		Mood:  ctx.Query("mood", ""),
		Page:  ctx.QueryInt("page", 1),
		Size:  ctx.QueryInt("size", 20),
	}

	if pinnedRaw := strings.TrimSpace(ctx.Query("pinned")); pinnedRaw != "" {
		parsed, parseErr := strconv.ParseBool(pinnedRaw)
		if parseErr != nil {
			return fiber.ErrBadRequest
		}
		req.Pinned = &parsed
	}

	responses, total, err := c.UseCase.Search(ctx.UserContext(), userID, req)
	if err != nil {
		return err
	}

	totalPage := int64(0)
	if req.Size > 0 {
		totalPage = int64(math.Ceil(float64(total) / float64(req.Size)))
	}

	return ctx.JSON(model.WebResponse[[]model.DailyNoteSummaryResponse]{
		Data: responses,
		Paging: &model.PageMetadata{
			Page:      req.Page,
			Size:      req.Size,
			TotalItem: total,
			TotalPage: totalPage,
		},
	})
}

func (c *NoteController) ListTags(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	resp, err := c.UseCase.ListTags(ctx.UserContext(), userID)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[[]model.TagResponse]{
		Data: resp,
	})
}
