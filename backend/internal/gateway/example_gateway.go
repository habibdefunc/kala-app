package gateway

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"time"

	"github.com/habibdefunc/kala-app/internal/model"
)

// ExampleHTTPGateway is an optional outbound gateway template for calling a downstream HTTP service.
// Replace or duplicate this for Kafka/RabbitMQ producers, Redis, or third-party HTTP APIs.
type ExampleHTTPGateway struct {
	BaseURL string
	Client  *http.Client
	Log     *slog.Logger
}

func NewExampleHTTPGateway(baseURL string, timeout time.Duration, log *slog.Logger) *ExampleHTTPGateway {
	return &ExampleHTTPGateway{
		BaseURL: baseURL,
		Client:  &http.Client{Timeout: timeout},
		Log:     log,
	}
}

func (g *ExampleHTTPGateway) SendEvent(ctx context.Context, event *model.ExampleEvent) error {
	payload, err := json.Marshal(event)
	if err != nil {
		return fmt.Errorf("failed to marshal event: %w", err)
	}

	req, err := http.NewRequestWithContext(ctx, http.MethodPost, g.BaseURL+"/events/examples", bytes.NewReader(payload))
	if err != nil {
		return fmt.Errorf("failed to create downstream request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := g.Client.Do(req)
	if err != nil {
		return fmt.Errorf("downstream request failed: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 400 {
		return fmt.Errorf("downstream returned status %d", resp.StatusCode)
	}

	g.Log.DebugContext(ctx, "example event dispatched to downstream", slog.String("id", event.ID), slog.String("action", event.Action))
	return nil
}
