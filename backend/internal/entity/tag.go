package entity

import "time"

type Tag struct {
	ID        string    `gorm:"column:id;type:uuid;primaryKey"`
	UserID    string    `gorm:"column:user_id;type:uuid;not null"`
	Name      string    `gorm:"column:name;type:varchar(50);not null"`
	CreatedAt time.Time `gorm:"column:created_at;autoCreateTime"`
}

func (Tag) TableName() string {
	return "tags"
}

type DailyNoteTag struct {
	DailyNoteID string `gorm:"column:daily_note_id;type:uuid;primaryKey"`
	TagID       string `gorm:"column:tag_id;type:uuid;primaryKey"`
}

func (DailyNoteTag) TableName() string {
	return "daily_note_tags"
}
