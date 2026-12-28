CREATE TABLE daily_note_tags (
    daily_note_id UUID NOT NULL REFERENCES daily_notes(id) ON DELETE CASCADE,
    tag_id        UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (daily_note_id, tag_id)
);

CREATE INDEX idx_daily_note_tags_tag_id ON daily_note_tags (tag_id);
