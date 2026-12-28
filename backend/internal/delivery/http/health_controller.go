package http

import (
	"log/slog"

	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/model"
	"gorm.io/gorm"
)

type HealthController struct {
	DB      *gorm.DB
	Log     *slog.Logger
	AppName string
}

func NewHealthController(db *gorm.DB, log *slog.Logger, appName string) *HealthController {
	if appName == "" {
		appName = "golang-clean-architecture"
	}
	return &HealthController{
		DB:      db,
		Log:     log,
		AppName: appName,
	}
}

func (c *HealthController) Check(ctx *fiber.Ctx) error {
	dbStatus := "not_configured"

	if c.DB != nil {
		sqlDB, err := c.DB.DB()
		if err != nil {
			c.Log.WarnContext(ctx.UserContext(), "health check: sql.DB unavailable", slog.Any("error", err))
			dbStatus = "disconnected"
		} else if err := sqlDB.PingContext(ctx.UserContext()); err != nil {
			c.Log.WarnContext(ctx.UserContext(), "health check: database ping error", slog.Any("error", err))
			dbStatus = "disconnected"
		} else {
			dbStatus = "connected"
		}
	}

	return ctx.JSON(model.WebResponse[fiber.Map]{
		Data: fiber.Map{
			"status":   "ok",
			"message":  "Server is running and API connected successfully",
			"app":      c.AppName,
			"database": dbStatus,
		},
	})
}
