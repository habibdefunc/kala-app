package config

import (
	"errors"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/model"
	"github.com/spf13/viper"
)

// NewFiber creates a configured Fiber v2 application with timeouts, body limit, and centralized JSON error handling.
func NewFiber(v *viper.Viper) *fiber.App {
	return fiber.New(fiber.Config{
		AppName:      v.GetString("APP_NAME"),
		Prefork:      v.GetBool("APP_PREFORK"),
		ReadTimeout:  10 * time.Second,
		WriteTimeout: 15 * time.Second,
		IdleTimeout:  60 * time.Second,
		BodyLimit:    1 * 1024 * 1024,
		ErrorHandler: NewErrorHandler(),
	})
}

func NewErrorHandler() fiber.ErrorHandler {
	return func(ctx *fiber.Ctx, err error) error {
		code := fiber.StatusInternalServerError
		message := model.ErrInternalServer.Error()

		var fiberErr *fiber.Error
		switch {
		case errors.As(err, &fiberErr):
			code = fiberErr.Code
			message = fiberErr.Message
		case errors.Is(err, model.ErrBadRequest):
			code = fiber.StatusBadRequest
			message = model.ErrBadRequest.Error()
		case errors.Is(err, model.ErrUnauthorized):
			code = fiber.StatusUnauthorized
			message = model.ErrUnauthorized.Error()
		case errors.Is(err, model.ErrForbidden):
			code = fiber.StatusForbidden
			message = model.ErrForbidden.Error()
		case errors.Is(err, model.ErrNotFound):
			code = fiber.StatusNotFound
			message = model.ErrNotFound.Error()
		case errors.Is(err, model.ErrConflict):
			code = fiber.StatusConflict
			message = model.ErrConflict.Error()
		case errors.Is(err, model.ErrInternalServer):
			code = fiber.StatusInternalServerError
			message = model.ErrInternalServer.Error()
		}

		return ctx.Status(code).JSON(fiber.Map{
			"errors": message,
		})
	}
}
