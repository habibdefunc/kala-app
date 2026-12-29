package config

import (
	"log/slog"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/delivery/http"
	"github.com/habibdefunc/kala-app/internal/delivery/http/middleware"
	"github.com/habibdefunc/kala-app/internal/delivery/http/route"
	"github.com/habibdefunc/kala-app/internal/repository"
	"github.com/habibdefunc/kala-app/internal/usecase"
	"github.com/spf13/viper"
	"gorm.io/gorm"
)

type BootstrapConfig struct {
	DB       *gorm.DB
	App      *fiber.App
	Log      *slog.Logger
	Validate *validator.Validate
	Config   *viper.Viper
}

func Bootstrap(cfg *BootstrapConfig) {
	// 1. Repositories
	userRepo := repository.NewUserRepository(cfg.Log)
	refreshTokenRepo := repository.NewRefreshTokenRepository(cfg.Log)
	dailyNoteRepo := repository.NewDailyNoteRepository(cfg.Log)
	tagRepo := repository.NewTagRepository(cfg.Log)

	// 2. Token Manager
	jwtManager := NewJWTManager(cfg.Config)

	// 3. Use Cases
	authUseCase := usecase.NewAuthUseCase(
		cfg.DB,
		cfg.Log,
		cfg.Validate,
		userRepo,
		refreshTokenRepo,
		jwtManager,
	)
	noteUseCase := usecase.NewNoteUseCase(
		cfg.DB,
		cfg.Log,
		cfg.Validate,
		dailyNoteRepo,
		tagRepo,
		userRepo,
	)
	userUseCase := usecase.NewUserUseCase(
		cfg.DB,
		cfg.Log,
		cfg.Validate,
		userRepo,
		dailyNoteRepo,
		noteUseCase,
		refreshTokenRepo,
	)

	// 4. Controllers
	healthController := http.NewHealthController(cfg.DB, cfg.Log, cfg.Config.GetString("APP_NAME"))
	authController := http.NewAuthController(authUseCase, cfg.Log)
	userController := http.NewUserController(userUseCase, cfg.Log)
	noteController := http.NewNoteController(noteUseCase, cfg.Log)

	// 5. Global Middleware & Routes
	routeConfig := route.RouteConfig{
		App:              cfg.App,
		Log:              cfg.Log,
		AllowOrigins:     cfg.Config.GetString("CORS_ALLOW_ORIGINS"),
		HealthController: healthController,
		AuthController:   authController,
		UserController:   userController,
		NoteController:   noteController,
		AuthMiddleware:   middleware.NewAuthMiddleware(cfg.Log, jwtManager),
	}
	routeConfig.Setup()
}
