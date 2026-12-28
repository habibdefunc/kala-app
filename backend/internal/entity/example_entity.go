package entity

// Example represents a sample database table / domain entity.
// Rename or duplicate this file when creating new domain entities.
type Example struct {
	ID          string `gorm:"column:id;primaryKey;size:100"`
	Name        string `gorm:"column:name;size:100;not null"`
	Description string `gorm:"column:description;type:text"`
	CreatedAt   int64  `gorm:"column:created_at;autoCreateTime:milli"`
	UpdatedAt   int64  `gorm:"column:updated_at;autoCreateTime:milli;autoUpdateTime:milli"`
}

func (e *Example) TableName() string {
	return "examples"
}
