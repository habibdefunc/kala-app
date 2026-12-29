import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { noteApi } from '@/features/api/note.api';
import { getMonthKey } from '@/utils/date';
import {
  parseEntries,
  serializeEntries,
  toggleChecklistLineInEntries,
} from '@/utils/note-entries';
import type { NotesFilterParams, UpsertDailyNoteRequest } from '@/features/types/note.types';

export const NOTE_QUERY_KEYS = {
  all: ['notes'] as const,
  byDate: (date: string) => ['notes', 'detail', date] as const,
  calendar: (month: string) => ['notes', 'calendar', month] as const,
  streak: ['notes', 'streak'] as const,
  search: (params: NotesFilterParams) => ['notes', 'search', params] as const,
  tags: ['tags'] as const,
};

export function useNoteByDate(date: string) {
  return useQuery({
    queryKey: NOTE_QUERY_KEYS.byDate(date),
    queryFn: ({ signal }) => noteApi.getNoteByDate(date, signal),
    enabled: Boolean(date),
  });
}

export function useUpsertNote(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpsertDailyNoteRequest) => noteApi.upsertNoteByDate(date, payload),
    onSuccess: (result) => {
      queryClient.setQueryData(NOTE_QUERY_KEYS.byDate(date), result.note);
      queryClient.setQueryData(NOTE_QUERY_KEYS.streak, result.streak);
      queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.calendar(getMonthKey(date)) });
      queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.tags });
      queryClient.invalidateQueries({ queryKey: ['notes', 'search'] });
    },
  });
}

export function useDeleteNote(date: string) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: () => noteApi.deleteNoteByDate(date),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.byDate(date) });
      queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.calendar(getMonthKey(date)) });
      queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.streak });
      queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.tags });
      queryClient.invalidateQueries({ queryKey: ['notes', 'search'] });
      toast.success('Catatan berhasil dihapus.');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useCalendarMonth(month: string) {
  return useQuery({
    queryKey: NOTE_QUERY_KEYS.calendar(month),
    queryFn: ({ signal }) => noteApi.getCalendarMonth(month, signal),
    enabled: Boolean(month),
  });
}

export function useStreak() {
  return useQuery({
    queryKey: NOTE_QUERY_KEYS.streak,
    queryFn: ({ signal }) => noteApi.getStreak(signal),
  });
}

export function useSearchNotes(params: NotesFilterParams, enabled = true) {
  return useQuery({
    queryKey: NOTE_QUERY_KEYS.search(params),
    queryFn: ({ signal }) => noteApi.searchNotes(params, signal),
    enabled,
  });
}

export function useTags() {
  return useQuery({
    queryKey: NOTE_QUERY_KEYS.tags,
    queryFn: ({ signal }) => noteApi.getTags(signal),
  });
}

export interface ToggleChecklistPayload {
  noteDate: string;
  entryIndex: number;
  checklistIdx: number;
  label: string;
}

export function useToggleChecklistInNote() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async ({ noteDate, entryIndex, checklistIdx, label }: ToggleChecklistPayload) => {
      const fullNote = await noteApi.getNoteByDate(noteDate);
      const entries = parseEntries(fullNote.content ?? '');
      const updatedEntries = toggleChecklistLineInEntries(entries, entryIndex, checklistIdx, label);
      if (!updatedEntries) {
        throw new Error('Kotak centang tidak ditemukan pada catatan ini.');
      }

      return noteApi.upsertNoteByDate(noteDate, {
        content: serializeEntries(updatedEntries),
        mood: fullNote.mood,
        is_pinned: fullNote.is_pinned,
      });
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: NOTE_QUERY_KEYS.all });
    },
    onError: (err: Error) => {
      toast.error(err.message || 'Gagal memperbarui ceklis.');
    },
  });
}
