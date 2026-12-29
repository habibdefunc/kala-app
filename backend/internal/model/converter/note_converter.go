package converter

import (
	"strings"

	"github.com/habibdefunc/kala-app/internal/entity"
	"github.com/habibdefunc/kala-app/internal/model"
)

func DailyNoteToResponse(note *entity.DailyNote) *model.DailyNoteResponse {
	tags := make([]string, 0, len(note.Tags))
	for _, t := range note.Tags {
		tags = append(tags, t.Name)
	}

	id := note.ID
	createdAt := note.CreatedAt.UTC()
	updatedAt := note.UpdatedAt.UTC()

	return &model.DailyNoteResponse{
		ID:        &id,
		Exists:    true,
		NoteDate:  note.NoteDate.Format("2006-01-02"),
		Content:   note.Content,
		Mood:      note.Mood,
		IsPinned:  note.IsPinned,
		Tags:      tags,
		CreatedAt: &createdAt,
		UpdatedAt: &updatedAt,
	}
}

func EmptyDailyNoteResponse(dateStr string) *model.DailyNoteResponse {
	return &model.DailyNoteResponse{
		ID:        nil,
		Exists:    false,
		NoteDate:  dateStr,
		Content:   "",
		Mood:      nil,
		IsPinned:  false,
		Tags:      []string{},
		CreatedAt: nil,
		UpdatedAt: nil,
	}
}

func DailyNoteToSummaryResponse(note *entity.DailyNote) model.DailyNoteSummaryResponse {
	tags := make([]string, 0, len(note.Tags))
	for _, t := range note.Tags {
		tags = append(tags, t.Name)
	}

	snippet := buildSnippet(note.Content, 160)

	return model.DailyNoteSummaryResponse{
		ID:        note.ID,
		NoteDate:  note.NoteDate.Format("2006-01-02"),
		Snippet:   snippet,
		Mood:      note.Mood,
		IsPinned:  note.IsPinned,
		Tags:      tags,
		UpdatedAt: note.UpdatedAt.UTC(),
	}
}

func buildSnippet(content string, maxRunes int) string {
	collapsed := strings.Join(strings.Fields(content), " ")
	runes := []rune(collapsed)
	if len(runes) <= maxRunes {
		return collapsed
	}
	return string(runes[:maxRunes]) + "..."
}
