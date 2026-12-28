export type MoodType = 'happy' | 'neutral' | 'tired' | 'stressed' | 'sad';

export interface DailyNote {
  id: string | null;
  exists: boolean;
  note_date: string;
  content: string;
  mood: MoodType | null;
  is_pinned: boolean;
  tags: string[];
  created_at: string | null;
  updated_at: string | null;
}

export interface StreakStats {
  current_streak: number;
  longest_streak: number;
  last_active_date: string | null;
  is_active_today: boolean;
}

export interface UpsertDailyNoteRequest {
  content: string;
  mood: MoodType | null;
  is_pinned: boolean;
}

export interface UpsertDailyNoteResponse {
  note: DailyNote;
  streak: StreakStats;
}

export interface DailyNoteSummary {
  id: string;
  note_date: string;
  snippet: string;
  mood: MoodType | null;
  is_pinned: boolean;
  tags: string[];
  updated_at: string;
}

export interface CalendarDay {
  note_date: string;
  has_content: boolean;
  mood: MoodType | null;
  is_pinned: boolean;
}

export interface TagItem {
  id: string;
  name: string;
  note_count: number;
}

export interface NotesFilterParams {
  q?: string;
  tag?: string;
  pinned?: boolean;
  mood?: MoodType;
  page?: number;
  size?: number;
}
