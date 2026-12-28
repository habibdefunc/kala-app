CREATE TABLE daily_notes (
    id         UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id    UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    note_date  DATE        NOT NULL,
    content    TEXT        NOT NULL DEFAULT '',
    mood       VARCHAR(20) NULL CHECK (mood IN ('happy', 'neutral', 'tired', 'stressed', 'sad')),
    is_pinned  BOOLEAN     NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    deleted_at TIMESTAMPTZ NULL,
    CONSTRAINT uq_daily_notes_user_date UNIQUE (user_id, note_date)
);

CREATE INDEX idx_daily_notes_user_date_desc ON daily_notes (user_id, note_date DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_daily_notes_user_pinned ON daily_notes (user_id, note_date DESC) WHERE is_pinned = TRUE AND deleted_at IS NULL;
CREATE INDEX idx_daily_notes_content_fts ON daily_notes USING GIN (to_tsvector('simple', content));
