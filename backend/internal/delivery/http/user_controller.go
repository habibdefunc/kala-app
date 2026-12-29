package http

import (
	"context"
	"log/slog"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/model"
)

type UserUseCase interface {
	GetMe(ctx context.Context, userID string) (*model.UserProfileResponse, error)
	UpdateProfile(ctx context.Context, userID string, req *model.UpdateProfileRequest) (*model.UserResponse, error)
	UpdatePreferences(ctx context.Context, userID string, req *model.UpdatePreferencesRequest) (*model.UserResponse, error)
	ChangePassword(ctx context.Context, userID string, req *model.ChangePasswordRequest) error
}

type UserController struct {
	UseCase UserUseCase
	Log     *slog.Logger
}

func NewUserController(useCase UserUseCase, log *slog.Logger) *UserController {
	return &UserController{
		UseCase: useCase,
		Log:     log,
	}
}

func (c *UserController) GetMe(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	resp, err := c.UseCase.GetMe(ctx.UserContext(), userID)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.UserProfileResponse]{
		Data: resp,
	})
}

func (c *UserController) UpdateProfile(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	req := new(model.UpdateProfileRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse update profile body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.UpdateProfile(ctx.UserContext(), userID, req)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.UserResponse]{
		Data: resp,
	})
}

func (c *UserController) UpdatePreferences(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	req := new(model.UpdatePreferencesRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse update preferences body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.UpdatePreferences(ctx.UserContext(), userID, req)
	if err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[*model.UserResponse]{
		Data: resp,
	})
}

func (c *UserController) ChangePassword(ctx *fiber.Ctx) error {
	userID, err := getAuthUserID(ctx)
	if err != nil {
		return err
	}

	req := new(model.ChangePasswordRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse change password body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	if err := c.UseCase.ChangePassword(ctx.UserContext(), userID, req); err != nil {
		return err
	}

	return ctx.JSON(model.WebResponse[bool]{
		Data: true,
	})
}
