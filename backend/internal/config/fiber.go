package config

import (
	"errors"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/spf13/viper"
)

// NewFiber creates a configured Fiber v2 application with centralized JSON error handling.
func NewFiber(v *viper.Viper) *fiber.App {
	return fiber.New(fiber.Config{
		AppName:      v.GetString("APP_NAME"),
		Prefork:      v.GetBool("APP_PREFORK"),
		ErrorHandler: NewErrorHandler(),
	})
}

func NewErrorHandler() fiber.ErrorHandler {
	return func(ctx *fiber.Ctx, err error) error {
		code := fiber.StatusInternalServerError

		var fiberErr *fiber.Error
		switch {
		case errors.As(err, &fiberErr):
			code = fiberErr.Code
		case errors.Is(err, model.ErrBadRequest):
			code = fiber.StatusBadRequest
		case errors.Is(err, model.ErrUnauthorized):
			code = fiber.StatusUnauthorized
		case errors.Is(err, model.ErrForbidden):
			code = fiber.StatusForbidden
		case errors.Is(err, model.ErrNotFound):
			code = fiber.StatusNotFound
		case errors.Is(err, model.ErrConflict):
			code = fiber.StatusConflict
		case errors.Is(err, model.ErrInternalServer):
			code = fiber.StatusInternalServerError
		}

		return ctx.Status(code).JSON(fiber.Map{
			"errors": err.Error(),
		})
	}
}
