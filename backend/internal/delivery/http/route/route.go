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
	App               *fiber.App
	Log               *slog.Logger
	HealthController  *http.HealthController
	ExampleController *http.ExampleController
	AuthMiddleware    fiber.Handler
}

func (c *RouteConfig) Setup() {
	c.SetupGlobalMiddleware()
	c.SetupGuestRoute()
	c.SetupAuthRoute()
}

func (c *RouteConfig) SetupGlobalMiddleware() {
	c.App.Use(recover.New())
	c.App.Use(requestid.New())
	c.App.Use(cors.New())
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

	// Example public CRUD routes (move to SetupAuthRoute when authentication is required)
	api := c.App.Group("/api")
	api.Post("/examples", c.ExampleController.Create)
	api.Get("/examples", c.ExampleController.List)
	api.Get("/examples/:id", c.ExampleController.Get)
	api.Put("/examples/:id", c.ExampleController.Update)
	api.Delete("/examples/:id", c.ExampleController.Delete)
}

func (c *RouteConfig) SetupAuthRoute() {
	// Register protected routes below using c.AuthMiddleware:
	// protected := c.App.Group("/api", c.AuthMiddleware)
	// protected.Get("/me", ...)
}
