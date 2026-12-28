package main

import (
	"context"
	"log/slog"
	"os/signal"
	"syscall"

	"github.com/habibdefunc/kala-app/internal/config"
	"github.com/habibdefunc/kala-app/internal/delivery/messaging"
)

// Optional worker entry point for background jobs or message broker consumers (Kafka/RabbitMQ).
func main() {
	viperConfig := config.NewViper()
	log := config.NewLogger(viperConfig)

	if !viperConfig.GetBool("WORKER_ENABLED") {
		log.Info("worker is disabled (set WORKER_ENABLED=true in .env to run)")
		return
	}

	ctx, stop := signal.NotifyContext(context.Background(), syscall.SIGINT, syscall.SIGTERM)
	defer stop()

	consumer := messaging.NewExampleConsumer(log)

	log.Info("starting worker...")
	if err := consumer.Start(ctx); err != nil {
		log.Error("worker stopped with error", slog.Any("error", err))
	}

	log.Info("worker exited cleanly")
}
