package config

import (
	"log/slog"
	"time"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/delivery/http"
	"github.com/habibdefunc/kala-app/internal/delivery/http/middleware"
	"github.com/habibdefunc/kala-app/internal/delivery/http/route"
	"github.com/habibdefunc/kala-app/internal/gateway"
	"github.com/habibdefunc/kala-app/internal/repository"
	"github.com/habibdefunc/kala-app/internal/usecase"
	"github.com/spf13/viper"
	"gorm.io/gorm"
)

// BootstrapConfig holds all shared infrastructure dependencies.
type BootstrapConfig struct {
	DB       *gorm.DB
	App      *fiber.App
	Log      *slog.Logger
	Validate *validator.Validate
	Config   *viper.Viper
}

// Bootstrap wires repositories, optional gateways, use cases, controllers, middleware, and routes.
func Bootstrap(cfg *BootstrapConfig) {
	// 1. Repositories
	exampleRepo := repository.NewExampleRepository(cfg.Log)

	// 2. Gateways (Optional — enabled via GATEWAY_ENABLED=true)
	var exampleGateway usecase.ExampleGateway
	if cfg.Config.GetBool("GATEWAY_ENABLED") {
		timeout := cfg.Config.GetInt("GATEWAY_TIMEOUT_SECONDS")
		if timeout <= 0 {
			timeout = 10
		}
		exampleGateway = gateway.NewExampleHTTPGateway(
			cfg.Config.GetString("GATEWAY_BASE_URL"),
			time.Duration(timeout)*time.Second,
			cfg.Log,
		)
	}

	// 3. Use Cases
	exampleUseCase := usecase.NewExampleUseCase(
		cfg.DB,
		cfg.Log,
		cfg.Validate,
		exampleRepo,
		exampleGateway,
	)

	// 4. Controllers
	healthController := http.NewHealthController(cfg.DB, cfg.Log, cfg.Config.GetString("APP_NAME"))
	exampleController := http.NewExampleController(exampleUseCase, cfg.Log)

	// 5. Global Middleware & Routes
	routeConfig := route.RouteConfig{
		App:               cfg.App,
		Log:               cfg.Log,
		HealthController:  healthController,
		ExampleController: exampleController,
		AuthMiddleware:    middleware.NewAuthMiddleware(cfg.Log),
	}
	routeConfig.Setup()
}
