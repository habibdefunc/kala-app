package usecase

import (
	"context"
	"errors"
	"log/slog"

	"github.com/go-playground/validator/v10"
	"github.com/google/uuid"
	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/habibdefunc/kala-app/internal/model/converter"
	"gorm.io/gorm"
)

// ExampleRepository defines the persistence contract required by ExampleUseCase.
type ExampleRepository interface {
	Create(ctx context.Context, db *gorm.DB, entity *entity.Example) error
	Update(ctx context.Context, db *gorm.DB, entity *entity.Example) error
	Delete(ctx context.Context, db *gorm.DB, entity *entity.Example) error
	FindById(ctx context.Context, db *gorm.DB, entity *entity.Example, id any) error
	Search(ctx context.Context, db *gorm.DB, request *model.SearchExampleRequest) ([]entity.Example, int64, error)
}

// ExampleGateway defines the optional outbound integration contract.
type ExampleGateway interface {
	SendEvent(ctx context.Context, event *model.ExampleEvent) error
}

type ExampleUseCase struct {
	DB       *gorm.DB
	Log      *slog.Logger
	Validate *validator.Validate
	Repo     ExampleRepository
	Gateway  ExampleGateway // Optional: nil when GATEWAY_ENABLED=false
}

func NewExampleUseCase(
	db *gorm.DB,
	log *slog.Logger,
	validate *validator.Validate,
	repo ExampleRepository,
	gateway ExampleGateway,
) *ExampleUseCase {
	return &ExampleUseCase{
		DB:       db,
		Log:      log,
		Validate: validate,
		Repo:     repo,
		Gateway:  gateway,
	}
}

func (u *ExampleUseCase) Create(ctx context.Context, req *model.CreateExampleRequest) (*model.ExampleResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid create example request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	item := &entity.Example{
		ID:          uuid.NewString(),
		Name:        req.Name,
		Description: req.Description,
	}

	if err := u.Repo.Create(ctx, tx, item); err != nil {
		u.Log.ErrorContext(ctx, "failed to create example", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit create example", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if u.Gateway != nil {
		if err := u.Gateway.SendEvent(ctx, converter.ExampleToEvent(item, "created")); err != nil {
			u.Log.WarnContext(ctx, "failed to dispatch example created event", slog.String("id", item.ID), slog.Any("error", err))
		}
	}

	return converter.ExampleToResponse(item), nil
}

func (u *ExampleUseCase) Get(ctx context.Context, req *model.GetExampleRequest) (*model.ExampleResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid get example request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	item := new(entity.Example)
	if err := u.Repo.FindById(ctx, u.DB, item, req.ID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find example", slog.String("id", req.ID), slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	return converter.ExampleToResponse(item), nil
}

func (u *ExampleUseCase) Update(ctx context.Context, req *model.UpdateExampleRequest) (*model.ExampleResponse, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid update example request", slog.Any("error", err))
		return nil, model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	item := new(entity.Example)
	if err := u.Repo.FindById(ctx, tx, item, req.ID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return nil, model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find example for update", slog.String("id", req.ID), slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	item.Name = req.Name
	item.Description = req.Description

	if err := u.Repo.Update(ctx, tx, item); err != nil {
		u.Log.ErrorContext(ctx, "failed to update example", slog.String("id", req.ID), slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit update example", slog.Any("error", err))
		return nil, model.ErrInternalServer
	}

	if u.Gateway != nil {
		if err := u.Gateway.SendEvent(ctx, converter.ExampleToEvent(item, "updated")); err != nil {
			u.Log.WarnContext(ctx, "failed to dispatch example updated event", slog.String("id", item.ID), slog.Any("error", err))
		}
	}

	return converter.ExampleToResponse(item), nil
}

func (u *ExampleUseCase) Delete(ctx context.Context, req *model.DeleteExampleRequest) error {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid delete example request", slog.Any("error", err))
		return model.ErrBadRequest
	}

	tx := u.DB.WithContext(ctx).Begin()
	defer tx.Rollback()

	item := new(entity.Example)
	if err := u.Repo.FindById(ctx, tx, item, req.ID); err != nil {
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return model.ErrNotFound
		}
		u.Log.ErrorContext(ctx, "failed to find example for delete", slog.String("id", req.ID), slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := u.Repo.Delete(ctx, tx, item); err != nil {
		u.Log.ErrorContext(ctx, "failed to delete example", slog.String("id", req.ID), slog.Any("error", err))
		return model.ErrInternalServer
	}

	if err := tx.Commit().Error; err != nil {
		u.Log.ErrorContext(ctx, "failed to commit delete example", slog.Any("error", err))
		return model.ErrInternalServer
	}

	if u.Gateway != nil {
		if err := u.Gateway.SendEvent(ctx, converter.ExampleToEvent(item, "deleted")); err != nil {
			u.Log.WarnContext(ctx, "failed to dispatch example deleted event", slog.String("id", item.ID), slog.Any("error", err))
		}
	}

	return nil
}

func (u *ExampleUseCase) Search(ctx context.Context, req *model.SearchExampleRequest) ([]model.ExampleResponse, int64, error) {
	if err := u.Validate.Struct(req); err != nil {
		u.Log.WarnContext(ctx, "invalid search example request", slog.Any("error", err))
		return nil, 0, model.ErrBadRequest
	}

	items, total, err := u.Repo.Search(ctx, u.DB, req)
	if err != nil {
		u.Log.ErrorContext(ctx, "failed to search examples", slog.Any("error", err))
		return nil, 0, model.ErrInternalServer
	}

	responses := make([]model.ExampleResponse, len(items))
	for i := range items {
		responses[i] = *converter.ExampleToResponse(&items[i])
	}

	return responses, total, nil
}
