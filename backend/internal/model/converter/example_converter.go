package converter

import (
	"time"

	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
)

func ExampleToResponse(e *entity.Example) *model.ExampleResponse {
	return &model.ExampleResponse{
		ID:          e.ID,
		Name:        e.Name,
		Description: e.Description,
		CreatedAt:   e.CreatedAt,
		UpdatedAt:   e.UpdatedAt,
	}
}

func ExampleToEvent(e *entity.Example, action string) *model.ExampleEvent {
	return &model.ExampleEvent{
		ID:        e.ID,
		Name:      e.Name,
		Action:    action,
		Timestamp: time.Now().UnixMilli(),
	}
}
