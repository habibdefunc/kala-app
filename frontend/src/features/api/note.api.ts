import { apiClient } from '@/lib/api-client';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  CalendarDay,
  DailyNote,
  DailyNoteSummary,
  NotesFilterParams,
  StreakStats,
  TagItem,
  UpsertDailyNoteRequest,
  UpsertDailyNoteResponse,
} from '@/features/types/note.types';

export const noteApi = {
  async getNoteByDate(date: string, signal?: AbortSignal): Promise<DailyNote> {
    const res = await apiClient.get<ApiResponse<DailyNote>>(`/api/notes/${date}`, { signal });
    return res.data.data;
  },

  async upsertNoteByDate(
    date: string,
    payload: UpsertDailyNoteRequest,
  ): Promise<UpsertDailyNoteResponse> {
    const res = await apiClient.put<ApiResponse<UpsertDailyNoteResponse>>(
      `/api/notes/${date}`,
      payload,
    );
    return res.data.data;
  },

  async deleteNoteByDate(date: string): Promise<boolean> {
    const res = await apiClient.delete<ApiResponse<boolean>>(`/api/notes/${date}`);
    return res.data.data;
  },

  async getCalendarMonth(month: string, signal?: AbortSignal): Promise<CalendarDay[]> {
    const res = await apiClient.get<ApiResponse<CalendarDay[]>>('/api/notes/calendar', {
      params: { month },
      signal,
    });
    return res.data.data ?? [];
  },

  async getStreak(signal?: AbortSignal): Promise<StreakStats> {
    const res = await apiClient.get<ApiResponse<StreakStats>>('/api/notes/streak', { signal });
    return res.data.data;
  },

  async searchNotes(
    params: NotesFilterParams,
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<DailyNoteSummary>> {
    const res = await apiClient.get<PaginatedResponse<DailyNoteSummary>>('/api/notes', {
      params,
      signal,
    });
    return {
      ...res.data,
      data: res.data.data ?? [],
    };
  },

  async getTags(signal?: AbortSignal): Promise<TagItem[]> {
    const res = await apiClient.get<ApiResponse<TagItem[]>>('/api/tags', { signal });
    return res.data.data ?? [];
  },
};
