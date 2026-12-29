package model

import "time"

type UpsertDailyNoteRequest struct {
	Content  string  `json:"content" validate:"max=50000"`
	Mood     *string `json:"mood" validate:"omitempty,oneof=happy neutral tired stressed sad"`
	IsPinned bool    `json:"is_pinned"`
}

type SearchNotesRequest struct {
	Query  string
	Tag    string
	Pinned *bool
	Mood   string
	Page   int
	Size   int
}

type DailyNoteResponse struct {
	ID        *string    `json:"id"`
	Exists    bool       `json:"exists"`
	NoteDate  string     `json:"note_date"`
	Content   string     `json:"content"`
	Mood      *string    `json:"mood"`
	IsPinned  bool       `json:"is_pinned"`
	Tags      []string   `json:"tags"`
	CreatedAt *time.Time `json:"created_at"`
	UpdatedAt *time.Time `json:"updated_at"`
}

type StreakResponse struct {
	CurrentStreak  int     `json:"current_streak"`
	LongestStreak  int     `json:"longest_streak"`
	LastActiveDate *string `json:"last_active_date"`
	IsActiveToday  bool    `json:"is_active_today"`
}

type UpsertDailyNoteResponse struct {
	Note   *DailyNoteResponse `json:"note"`
	Streak *StreakResponse    `json:"streak"`
}

type DailyNoteSummaryResponse struct {
	ID        string    `json:"id"`
	NoteDate  string    `json:"note_date"`
	Snippet   string    `json:"snippet"`
	Mood      *string   `json:"mood"`
	IsPinned  bool      `json:"is_pinned"`
	Tags      []string  `json:"tags"`
	UpdatedAt time.Time `json:"updated_at"`
}

type CalendarDayResponse struct {
	NoteDate   string  `json:"note_date"`
	HasContent bool    `json:"has_content"`
	Mood       *string `json:"mood"`
	IsPinned   bool    `json:"is_pinned"`
}

type TagResponse struct {
	ID        string `json:"id"`
	Name      string `json:"name"`
	NoteCount int64  `json:"note_count"`
}
