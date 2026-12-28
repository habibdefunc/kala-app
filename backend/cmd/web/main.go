package main

import (
	"fmt"
	"log/slog"
	"os"

	"github.com/habibdefunc/kala-app/internal/config"
)

func main() {
	viperConfig := config.NewViper()
	log := config.NewLogger(viperConfig)
	db := config.NewDatabase(viperConfig, log)
	validate := config.NewValidator()
	app := config.NewFiber(viperConfig)

	config.Bootstrap(&config.BootstrapConfig{
		DB:       db,
		App:      app,
		Log:      log,
		Validate: validate,
		Config:   viperConfig,
	})

	webPort := viperConfig.GetInt("APP_PORT")
	if webPort <= 0 {
		webPort = 3000
	}
	if err := app.Listen(fmt.Sprintf(":%d", webPort)); err != nil {
		log.Error("failed to start server", slog.Any("error", err))
		os.Exit(1)
	}
}
