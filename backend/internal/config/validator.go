package config

import (
	"github.com/go-playground/validator/v10"
)

// NewValidator creates a go-playground validator instance.
func NewValidator() *validator.Validate {
	return validator.New()
}
