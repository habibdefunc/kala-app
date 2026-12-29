package entity

import (
	"time"

	"gorm.io/gorm"
)

type DailyNote struct {
	ID        string         `gorm:"column:id;type:uuid;primaryKey"`
	UserID    string         `gorm:"column:user_id;type:uuid;not null"`
	NoteDate  time.Time      `gorm:"column:note_date;type:date;not null"`
	Content   string         `gorm:"column:content;type:text;not null;default:''"`
	Mood      *string        `gorm:"column:mood;type:varchar(20)"`
	IsPinned  bool           `gorm:"column:is_pinned;not null;default:false"`
	CreatedAt time.Time      `gorm:"column:created_at;autoCreateTime"`
	UpdatedAt time.Time      `gorm:"column:updated_at;autoUpdateTime"`
	DeletedAt gorm.DeletedAt `gorm:"column:deleted_at;index"`
	Tags      []Tag          `gorm:"many2many:daily_note_tags;joinForeignKey:DailyNoteID;joinReferences:TagID"`
}

func (DailyNote) TableName() string {
	return "daily_notes"
}
