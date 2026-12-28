package config

import (
	"fmt"
	"os"

	"github.com/spf13/viper"
)

// NewViper loads configuration from .env (checking current dir and parent dir for test/)
// and automatically reads OS environment variables.
func NewViper() *viper.Viper {
	v := viper.New()
	v.SetConfigType("env")
	v.AutomaticEnv()

	for _, path := range []string{".env", "../.env"} {
		if _, err := os.Stat(path); err == nil {
			v.SetConfigFile(path)
			if err := v.ReadInConfig(); err != nil {
				panic(fmt.Errorf("fatal error reading config file %s: %w", path, err))
			}
			break
		}
	}

	return v
}
