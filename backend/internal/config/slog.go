package config

import (
	"log/slog"
	"os"
	"strings"

	"github.com/spf13/viper"
)

// NewLogger creates a structured *slog.Logger (stdlib Go) configured from Viper.
func NewLogger(v *viper.Viper) *slog.Logger {
	level := parseLogLevel(v.GetString("LOG_LEVEL"))
	format := strings.ToLower(v.GetString("LOG_FORMAT"))

	opts := &slog.HandlerOptions{
		Level: level,
	}

	var handler slog.Handler
	if format == "text" {
		handler = slog.NewTextHandler(os.Stdout, opts)
	} else {
		handler = slog.NewJSONHandler(os.Stdout, opts)
	}

	logger := slog.New(handler).With(
		slog.String("app", v.GetString("APP_NAME")),
		slog.String("env", v.GetString("APP_ENV")),
	)
	slog.SetDefault(logger)

	return logger
}

func parseLogLevel(raw string) slog.Level {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "debug":
		return slog.LevelDebug
	case "warn", "warning":
		return slog.LevelWarn
	case "error":
		return slog.LevelError
	default:
		return slog.LevelInfo
	}
}
