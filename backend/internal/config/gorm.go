package config

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"strings"
	"time"

	"github.com/spf13/viper"
	"gorm.io/driver/mysql"
	"gorm.io/driver/postgres"
	"gorm.io/gorm"
	gormlogger "gorm.io/gorm/logger"
)

// NewDatabase opens a GORM database connection supporting both MySQL and PostgreSQL via DB_DRIVER.
// Returns nil when DB_HOST or DB_NAME is empty so the HTTP server can still boot without a database.
func NewDatabase(v *viper.Viper, log *slog.Logger) *gorm.DB {
	driver := strings.ToLower(strings.TrimSpace(v.GetString("DB_DRIVER")))
	username := v.GetString("DB_USERNAME")
	password := v.GetString("DB_PASSWORD")
	host := strings.TrimSpace(v.GetString("DB_HOST"))
	port := v.GetInt("DB_PORT")
	database := strings.TrimSpace(v.GetString("DB_NAME"))

	if host == "" || database == "" {
		log.Warn("database connection skipped (DB_HOST or DB_NAME is empty)")
		return nil
	}
	sslMode := v.GetString("DB_SSLMODE")
	if sslMode == "" {
		sslMode = "disable"
	}
	timezone := v.GetString("DB_TIMEZONE")
	if timezone == "" {
		timezone = "Asia/Jakarta"
	}

	idleConn := v.GetInt("DB_POOL_IDLE")
	if idleConn <= 0 {
		idleConn = 10
	}
	maxConn := v.GetInt("DB_POOL_MAX")
	if maxConn <= 0 {
		maxConn = 100
	}
	maxLifeTime := v.GetInt("DB_POOL_LIFETIME")
	if maxLifeTime <= 0 {
		maxLifeTime = 300
	}

	var dialector gorm.Dialector
	switch driver {
	case "postgres", "postgresql":
		dsn := fmt.Sprintf(
			"host=%s user=%s password=%s dbname=%s port=%d sslmode=%s TimeZone=%s",
			host, username, password, database, port, sslMode, timezone,
		)
		dialector = postgres.Open(dsn)
	case "mysql", "":
		dsn := fmt.Sprintf(
			"%s:%s@tcp(%s:%d)/%s?charset=utf8mb4&parseTime=True&loc=Local",
			username, password, host, port, database,
		)
		dialector = mysql.Open(dsn)
	default:
		log.Error("unsupported DB_DRIVER", slog.String("driver", driver))
		panic(fmt.Errorf("unsupported DB_DRIVER: %s (supported: mysql, postgres)", driver))
	}

	db, err := gorm.Open(dialector, &gorm.Config{
		Logger: newSlogGormLogger(log, 200*time.Millisecond),
	})
	if err != nil {
		log.Error("failed to connect database", slog.String("driver", driver), slog.Any("error", err))
		panic(fmt.Errorf("failed to connect database: %w", err))
	}

	sqlDB, err := db.DB()
	if err != nil {
		log.Error("failed to get sql.DB", slog.Any("error", err))
		panic(fmt.Errorf("failed to get sql.DB: %w", err))
	}

	sqlDB.SetMaxIdleConns(idleConn)
	sqlDB.SetMaxOpenConns(maxConn)
	sqlDB.SetConnMaxLifetime(time.Duration(maxLifeTime) * time.Second)

	log.Info("database connected", slog.String("driver", driver), slog.String("host", host), slog.Int("port", port), slog.String("database", database))
	return db
}

// slogGormLogger adapts Go's standard *slog.Logger to GORM's logger.Interface.
type slogGormLogger struct {
	log           *slog.Logger
	slowThreshold time.Duration
	level         gormlogger.LogLevel
}

func newSlogGormLogger(log *slog.Logger, slowThreshold time.Duration) gormlogger.Interface {
	return &slogGormLogger{
		log:           log,
		slowThreshold: slowThreshold,
		level:         gormlogger.Info,
	}
}

func (l *slogGormLogger) LogMode(level gormlogger.LogLevel) gormlogger.Interface {
	cp := *l
	cp.level = level
	return &cp
}

func (l *slogGormLogger) Info(ctx context.Context, msg string, data ...interface{}) {
	if l.level >= gormlogger.Info {
		l.log.InfoContext(ctx, fmt.Sprintf(msg, data...))
	}
}

func (l *slogGormLogger) Warn(ctx context.Context, msg string, data ...interface{}) {
	if l.level >= gormlogger.Warn {
		l.log.WarnContext(ctx, fmt.Sprintf(msg, data...))
	}
}

func (l *slogGormLogger) Error(ctx context.Context, msg string, data ...interface{}) {
	if l.level >= gormlogger.Error {
		l.log.ErrorContext(ctx, fmt.Sprintf(msg, data...))
	}
}

func (l *slogGormLogger) Trace(ctx context.Context, begin time.Time, fc func() (sql string, rowsAffected int64), err error) {
	if l.level <= gormlogger.Silent {
		return
	}

	elapsed := time.Since(begin)
	sql, rows := fc()

	switch {
	case err != nil && !errors.Is(err, gorm.ErrRecordNotFound) && l.level >= gormlogger.Error:
		l.log.ErrorContext(ctx, "gorm query error",
			slog.Duration("elapsed", elapsed),
			slog.Int64("rows", rows),
			slog.String("sql", sql),
			slog.Any("error", err),
		)
	case elapsed > l.slowThreshold && l.slowThreshold != 0 && l.level >= gormlogger.Warn:
		l.log.WarnContext(ctx, "gorm slow query",
			slog.Duration("elapsed", elapsed),
			slog.Int64("rows", rows),
			slog.String("sql", sql),
		)
	case l.level >= gormlogger.Info:
		l.log.DebugContext(ctx, "gorm query",
			slog.Duration("elapsed", elapsed),
			slog.Int64("rows", rows),
			slog.String("sql", sql),
		)
	}
}
