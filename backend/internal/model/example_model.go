package model

// ExampleResponse is the DTO returned to API clients.
type ExampleResponse struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Description string `json:"description,omitempty"`
	CreatedAt   int64  `json:"created_at"`
	UpdatedAt   int64  `json:"updated_at"`
}

type CreateExampleRequest struct {
	Name        string `json:"name" validate:"required,max=100"`
	Description string `json:"description" validate:"max=500"`
}

type UpdateExampleRequest struct {
	ID          string `json:"-" validate:"required,max=100"`
	Name        string `json:"name" validate:"required,max=100"`
	Description string `json:"description" validate:"max=500"`
}

type GetExampleRequest struct {
	ID string `json:"-" validate:"required,max=100"`
}

type DeleteExampleRequest struct {
	ID string `json:"-" validate:"required,max=100"`
}

type SearchExampleRequest struct {
	Name string `json:"name" validate:"max=100"`
	Page int    `json:"page" validate:"min=1"`
	Size int    `json:"size" validate:"min=1,max=100"`
}

// ExampleEvent is the optional outbound DTO sent via Gateway to a downstream service or message broker.
type ExampleEvent struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	Action    string `json:"action"`
	Timestamp int64  `json:"timestamp"`
}
