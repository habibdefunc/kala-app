package messaging

import (
	"context"
	"log/slog"
)

// ExampleConsumer is an optional messaging consumer template (e.g. Kafka, RabbitMQ, NATS).
type ExampleConsumer struct {
	Log *slog.Logger
}

func NewExampleConsumer(log *slog.Logger) *ExampleConsumer {
	return &ExampleConsumer{
		Log: log,
	}
}

func (c *ExampleConsumer) Start(ctx context.Context) error {
	c.Log.InfoContext(ctx, "example consumer started, waiting for messages...")
	<-ctx.Done()
	c.Log.Info("example consumer stopping...")
	return nil
}
