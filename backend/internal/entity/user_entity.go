package entity

import (
	"time"

	"gorm.io/gorm"
)

type User struct {
	ID                        string         `gorm:"column:id;type:uuid;primaryKey;default:gen_random_uuid()"`
	Name                      string         `gorm:"column:name;size:100;not null"`
	Email                     string         `gorm:"column:email;size:255;not null"`
	PasswordHash              string         `gorm:"column:password_hash;size:255;not null"`
	Bio                       *string        `gorm:"column:bio;size:160"`
	ThemePreference string         `gorm:"column:theme_preference;size:10;not null;default:light"`
	Timezone        string         `gorm:"column:timezone;size:64;not null;default:Asia/Jakarta"`
	CreatedAt       time.Time      `gorm:"column:created_at;autoCreateTime"`
	UpdatedAt                 time.Time      `gorm:"column:updated_at;autoCreateTime;autoUpdateTime"`
	DeletedAt                 gorm.DeletedAt `gorm:"column:deleted_at;index"`
}

func (u *User) TableName() string {
	return "users"
}