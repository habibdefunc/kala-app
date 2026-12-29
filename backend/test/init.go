package test

import (
	"log/slog"

	"github.com/go-playground/validator/v10"
	"github.com/gofiber/fiber/v2"
	"github.com/habibdefunc/kala-app/internal/config"
	"github.com/spf13/viper"
	"gorm.io/gorm"
)

var (
	app         *fiber.App
	db          *gorm.DB
	viperConfig *viper.Viper
	log         *slog.Logger
	validate    *validator.Validate
)

func init() {
	viperConfig = config.NewViper()
	log = config.NewLogger(viperConfig)
	validate = config.NewValidator()
	app = config.NewFiber(viperConfig)
	db = config.NewDatabase(viperConfig, log)

	config.Bootstrap(&config.BootstrapConfig{
		DB:       db,
		App:      app,
		Log:      log,
		Validate: validate,
		Config:   viperConfig,
	})
}
