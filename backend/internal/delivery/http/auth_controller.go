package http

import (
	"context"
	"log/slog"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/model"
)

type AuthUseCase interface {
	Register(ctx context.Context, req *model.RegisterRequest) (*model.AuthResponse, error)
	Login(ctx context.Context, req *model.LoginRequest) (*model.AuthResponse, error)
	Logout(ctx context.Context, req *model.LogoutRequest) error
}

type AuthController struct {
	UseCase AuthUseCase
	Log     *slog.Logger
}

func NewAuthController(useCase AuthUseCase, log *slog.Logger) *AuthController {
	return &AuthController{
		UseCase: useCase,
		Log:     log,
	}
}

func (c *AuthController) Register(ctx *fiber.Ctx) error {
	req := new(model.RegisterRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse register body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.Register(ctx.UserContext(), req)
	if err != nil {
		return err
	}

	return ctx.Status(fiber.StatusCreated).JSON(model.WebResponse[*model.AuthResponse]{
		Data: resp,
	})
}

func (c *AuthController) Login(ctx *fiber.Ctx) error {
	req := new(model.LoginRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse login body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	resp, err := c.UseCase.Login(ctx.UserContext(), req)
	if err != nil {
		return err
	}

	return ctx.Status(fiber.StatusOK).JSON(model.WebResponse[*model.AuthResponse]{
		Data: resp,
	})
}

func (c *AuthController) Logout(ctx *fiber.Ctx) error {
	req := new(model.LogoutRequest)
	if err := ctx.BodyParser(req); err != nil {
		c.Log.WarnContext(ctx.UserContext(), "failed to parse logout body", slog.Any("error", err))
		return fiber.ErrBadRequest
	}

	if err := c.UseCase.Logout(ctx.UserContext(), req); err != nil {
		return err
	}

	return ctx.Status(fiber.StatusOK).JSON(model.WebResponse[bool]{
		Data: true,
	})
}