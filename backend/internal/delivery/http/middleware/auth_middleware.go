package middleware

import (
	"log/slog"
	"strings"

	"github.com/gofiber/fiber/v2"
)

const ContextUserIDKey = "user_id"

type AccessTokenParser interface {
	ParseAccessToken(tokenString string) (string, error)
}

func NewAuthMiddleware(log *slog.Logger, parser AccessTokenParser) fiber.Handler {
	return func(ctx *fiber.Ctx) error {
		header := strings.TrimSpace(ctx.Get("Authorization"))
		if header == "" {
			log.WarnContext(ctx.UserContext(), "missing Authorization header", slog.String("path", ctx.Path()))
			return fiber.ErrUnauthorized
		}

		parts := strings.SplitN(header, " ", 2)
		if len(parts) != 2 || !strings.EqualFold(parts[0], "Bearer") || strings.TrimSpace(parts[1]) == "" {
			log.WarnContext(ctx.UserContext(), "invalid Authorization header format", slog.String("path", ctx.Path()))
			return fiber.ErrUnauthorized
		}

		userID, err := parser.ParseAccessToken(strings.TrimSpace(parts[1]))
		if err != nil {
			log.WarnContext(ctx.UserContext(), "invalid or expired access token", slog.Any("error", err))
			return fiber.ErrUnauthorized
		}

		ctx.Locals(ContextUserIDKey, userID)
		return ctx.Next()
	}
}
