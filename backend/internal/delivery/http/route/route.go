package route

import (
	"log/slog"
	"time"

	"github.com/gofiber/fiber/v2"
	"github.com/gofiber/fiber/v2/middleware/cors"
	"github.com/gofiber/fiber/v2/middleware/recover"
	"github.com/gofiber/fiber/v2/middleware/requestid"
	"github.com/habibdefunc/kala-app/internal/delivery/http"
)

type RouteConfig struct {
	App              *fiber.App
	Log              *slog.Logger
	AllowOrigins     string
	HealthController *http.HealthController
	AuthController   *http.AuthController
	UserController   *http.UserController
	NoteController   *http.NoteController
	AuthMiddleware   fiber.Handler
}

func (c *RouteConfig) Setup() {
	c.SetupGlobalMiddleware()
	c.SetupGuestRoute()
	c.SetupAuthRoute()
}

func (c *RouteConfig) SetupGlobalMiddleware() {
	c.App.Use(recover.New())
	c.App.Use(requestid.New())
	allowOrigins := c.AllowOrigins
	if allowOrigins == "" {
		allowOrigins = "*"
	}
	c.App.Use(cors.New(cors.Config{
		AllowOrigins: allowOrigins,
		AllowHeaders: "Origin, Content-Type, Accept, Authorization",
		AllowMethods: "GET, POST, PUT, PATCH, DELETE, OPTIONS",
	}))
	c.App.Use(func(ctx *fiber.Ctx) error {
		start := time.Now()
		err := ctx.Next()
		c.Log.InfoContext(ctx.UserContext(), "http request",
			slog.String("request_id", ctx.GetRespHeader(fiber.HeaderXRequestID)),
			slog.String("method", ctx.Method()),
			slog.String("path", ctx.Path()),
			slog.Int("status", ctx.Response().StatusCode()),
			slog.Duration("latency", time.Since(start)),
		)
		return err
	})
}

func (c *RouteConfig) SetupGuestRoute() {
	c.App.Get("/", c.HealthController.Check)
	c.App.Get("/health", c.HealthController.Check)

	api := c.App.Group("/api")
	api.Post("/auth/register", c.AuthController.Register)
	api.Post("/auth/login", c.AuthController.Login)
}

func (c *RouteConfig) SetupAuthRoute() {
	protected := c.App.Group("/api", c.AuthMiddleware)

	// Auth Session
	protected.Post("/auth/logout", c.AuthController.Logout)

	// User Profile, Preferences & Security
	protected.Get("/me", c.UserController.GetMe)
	protected.Patch("/me", c.UserController.UpdateProfile)
	protected.Patch("/me/preferences", c.UserController.UpdatePreferences)
	protected.Put("/me/password", c.UserController.ChangePassword)

	// Daily Notes & Tags
	protected.Get("/notes", c.NoteController.Search)
	protected.Get("/notes/calendar", c.NoteController.GetCalendar)
	protected.Get("/notes/streak", c.NoteController.GetStreak)
	protected.Get("/notes/:date", c.NoteController.GetByDate)
	protected.Put("/notes/:date", c.NoteController.UpsertByDate)
	protected.Delete("/notes/:date", c.NoteController.DeleteByDate)
	protected.Get("/tags", c.NoteController.ListTags)
}
