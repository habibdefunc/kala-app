package middleware

import (
	"log/slog"
	"strings"

	"github.com/gofiber/fiber/v2"
)

// NewAuthMiddleware is a starter authentication middleware template.
// Replace the token check with your JWT or session verification logic.
func NewAuthMiddleware(log *slog.Logger) fiber.Handler {
	return func(ctx *fiber.Ctx) error {
		token := strings.TrimSpace(ctx.Get("Authorization"))
		if token == "" {
			log.WarnContext(ctx.UserContext(), "missing Authorization header", slog.String("path", ctx.Path()))
			return fiber.ErrUnauthorized
		}

		ctx.Locals("auth_token", token)
		return ctx.Next()
	}
}
