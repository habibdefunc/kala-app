import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Hash,
  List,
  ListChecks,
  Pin,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatLongDate, getTodayDateString, shiftDateKey } from '@/utils/date';
import { useDeleteNote, useNoteByDate, useUpsertNote } from '@/features/hooks/useNotes';
import { MoodSelector } from '@/features/components/MoodSelector';
import { Button } from '@/components/ui/Button';
import { StateView } from '@/components/common/StateView';
import type { MoodType } from '@/features/types/note.types';

interface NoteEditorProps {
  dateKey: string;
  onChangeDate: (nextDateKey: string) => void;
  onSelectTag: (tag: string) => void;
}

type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface ChecklistRow {
  lineIndex: number;
  checked: boolean;
  text: string;
}

const CHECKLIST_REGEX = /^(\s*)\[([ xX])\]\s*(.*)$/;
const HASHTAG_REGEX = /#([a-zA-Z0-9_-]+)/g;

function extractChecklistRows(content: string): ChecklistRow[] {
  const lines = content.split('\n');
  const rows: ChecklistRow[] = [];
  lines.forEach((line, index) => {
    const match = line.match(CHECKLIST_REGEX);
    if (match) {
      rows.push({
        lineIndex: index,
        checked: match[2].toLowerCase() === 'x',
        text: match[3],
      });
    }
  });
  return rows;
}

function extractInlineTags(content: string): string[] {
  const found = new Set<string>();
  for (const match of content.matchAll(HASHTAG_REGEX)) {
    found.add(match[1].toLowerCase());
  }
  return Array.from(found);
}

export function NoteEditor({ dateKey, onChangeDate, onSelectTag }: NoteEditorProps) {
  const today = getTodayDateString();
  const isToday = dateKey === today;

  const noteQuery = useNoteByDate(dateKey);
  const upsertMutation = useUpsertNote(dateKey);
  const deleteMutation = useDeleteNote(dateKey);

  const [content, setContent] = useState('');
  const [mood, setMood] = useState<MoodType | null>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [confirmDelete, setConfirmDelete] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const debounceTimerRef = useRef<number | null>(null);
  const hydratedDateRef = useRef<string | null>(null);

  useEffect(() => {
    hydratedDateRef.current = null;
    setConfirmDelete(false);
    setSaveStatus('idle');
    if (debounceTimerRef.current) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
  }, [dateKey]);

  useEffect(() => {
    if (noteQuery.data && hydratedDateRef.current !== dateKey) {
      setContent(noteQuery.data.content ?? '');
      setMood(noteQuery.data.mood ?? null);
      setIsPinned(Boolean(noteQuery.data.is_pinned));
      hydratedDateRef.current = dateKey;
      setSaveStatus(noteQuery.data.exists ? 'saved' : 'idle');
    }
  }, [noteQuery.data, dateKey]);

  useEffect(() => {
    return () => {
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
    };
  }, []);

  const persistNote = useCallback(
    (nextContent: string, nextMood: MoodType | null, nextPinned: boolean) => {
      setSaveStatus('saving');
      upsertMutation.mutate(
        {
          content: nextContent,
          mood: nextMood,
          is_pinned: nextPinned,
        },
        {
          onSuccess: () => setSaveStatus('saved'),
          onError: () => setSaveStatus('error'),
        },
      );
    },
    [upsertMutation],
  );

  const scheduleAutoSave = useCallback(
    (nextContent: string, nextMood: MoodType | null, nextPinned: boolean) => {
      setSaveStatus('saving');
      if (debounceTimerRef.current) {
        window.clearTimeout(debounceTimerRef.current);
      }
      debounceTimerRef.current = window.setTimeout(() => {
        persistNote(nextContent, nextMood, nextPinned);
      }, 600);
    },
    [persistNote],
  );

  const handleContentChange = (nextValue: string) => {
    setContent(nextValue);
    scheduleAutoSave(nextValue, mood, isPinned);
  };

  const handleMoodChange = (nextMood: MoodType | null) => {
    setMood(nextMood);
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    persistNote(content, nextMood, isPinned);
  };

  const handleTogglePin = () => {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    persistNote(content, mood, nextPinned);
  };

  const insertSnippet = (snippet: string) => {
    const el = textareaRef.current;
    if (!el) {
      const next = content ? `${content}\n${snippet}` : snippet;
      handleContentChange(next);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const needsNewline =
      snippet !== '#' && start > 0 && content[start - 1] !== '\n';
    const insertion = needsNewline ? `\n${snippet}` : snippet;
    const next = `${content.slice(0, start)}${insertion}${content.slice(end)}`;
    handleContentChange(next);

    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const toggleChecklistLine = (lineIndex: number) => {
    const lines = content.split('\n');
    const target = lines[lineIndex];
    if (target === undefined) return;
    const match = target.match(CHECKLIST_REGEX);
    if (!match) return;
    const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
    lines[lineIndex] = `${match[1]}[${nextMark}] ${match[3]}`;
    const next = lines.join('\n');
    setContent(next);
    if (debounceTimerRef.current) window.clearTimeout(debounceTimerRef.current);
    persistNote(next, mood, isPinned);
  };

  const handleConfirmDelete = () => {
    deleteMutation.mutate(undefined, {
      onSuccess: () => {
        setContent('');
        setMood(null);
        setIsPinned(false);
        setConfirmDelete(false);
        setSaveStatus('idle');
      },
    });
  };

  const checklistRows = useMemo(() => extractChecklistRows(content), [content]);
  const detectedTags = useMemo(() => extractInlineTags(content), [content]);

  if (noteQuery.isLoading) {
    return <StateView kind="loading" title={`Memuat catatan ${formatLongDate(dateKey)}...`} />;
  }

  if (noteQuery.isError) {
    return (
      <StateView
        kind="error"
        title="Gagal memuat catatan"
        description={noteQuery.error?.message || 'Periksa koneksi ke server backend.'}
        actionLabel="Coba lagi"
        onAction={() => noteQuery.refetch()}
      />
    );
  }

  return (
    <div className="mx-auto flex w-full max-w-[700px] flex-col gap-5 pb-20 lg:pb-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeDate(shiftDateKey(dateKey, -1))}
            aria-label="Hari sebelumnya"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
          <div>
            <h1 className="text-lg font-bold tracking-tight text-[var(--kala-text)] sm:text-2xl">
              {formatLongDate(dateKey)}
            </h1>
            {!isToday ? (
              <button
                type="button"
                onClick={() => onChangeDate(today)}
                className="text-xs font-medium text-[var(--kala-accent)] hover:underline"
              >
                Kembali ke hari ini
              </button>
            ) : (
              <p className="text-xs text-[var(--kala-text-muted)]">Hari ini</p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeDate(shiftDateKey(dateKey, 1))}
            aria-label="Hari berikutnya"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <div className="flex items-center gap-1.5">
          <Button
            variant={isPinned ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleTogglePin}
            aria-pressed={isPinned}
            aria-label={isPinned ? 'Lepas pin catatan' : 'Tandai catatan penting'}
          >
            <Pin className="h-4 w-4" aria-hidden="true" />
            <span className="hidden sm:inline">{isPinned ? 'Penting' : 'Pin'}</span>
          </Button>

          {noteQuery.data?.exists ? (
            confirmDelete ? (
              <div className="flex items-center gap-1">
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleConfirmDelete}
                  loading={deleteMutation.isPending}
                >
                  Hapus
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setConfirmDelete(false)}>
                  Batal
                </Button>
              </div>
            ) : (
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setConfirmDelete(true)}
                aria-label="Hapus catatan hari ini"
              >
                <Trash2 className="h-4 w-4" aria-hidden="true" />
              </Button>
            )
          ) : null}
        </div>
      </div>

      <MoodSelector value={mood} onChange={handleMoodChange} />

      <div className="flex flex-col rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] transition-colors focus-within:border-[var(--kala-accent)]">
        <label htmlFor="kala-note-textarea" className="sr-only">
          Catatan harian untuk {formatLongDate(dateKey)}
        </label>
        <textarea
          ref={textareaRef}
          id="kala-note-textarea"
          value={content}
          onChange={(e) => handleContentChange(e.target.value)}
          placeholder="Ada cerita apa hari ini? Tulis bebas saja, misal kegiatan, jajan 50rb #makan, atau [ ] rencana kecil..."
          rows={12}
          className="min-h-[300px] w-full resize-y rounded-t-xl bg-transparent px-4 py-4 text-[15px] leading-[1.75] text-[var(--kala-text)] placeholder:text-[var(--kala-text-muted)] focus:outline-none sm:min-h-[380px] sm:px-6 sm:py-5 sm:text-base"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--kala-border)] px-3 py-2 sm:px-4">
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => insertSnippet('• ')}
              aria-label="Tambahkan poin daftar"
              className="px-2.5 text-xs"
            >
              <List className="h-4 w-4" aria-hidden="true" />
              <span>Poin</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => insertSnippet('[ ] ')}
              aria-label="Tambahkan kotak centang"
              className="px-2.5 text-xs"
            >
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              <span>Ceklis</span>
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => insertSnippet('#')}
              aria-label="Tambahkan tagar"
              className="px-2.5 text-xs"
            >
              <Hash className="h-4 w-4" aria-hidden="true" />
              <span>Tag</span>
            </Button>
          </div>

          <div className="flex items-center gap-2 text-xs" aria-live="polite">
            {saveStatus === 'saving' ? (
              <span className="text-[var(--kala-text-muted)]">Menyimpan...</span>
            ) : saveStatus === 'saved' ? (
              <span className="inline-flex items-center gap-1 text-[var(--kala-success)]">
                <Check className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Tersimpan otomatis</span>
              </span>
            ) : saveStatus === 'error' ? (
              <button
                type="button"
                onClick={() => persistNote(content, mood, isPinned)}
                className="inline-flex items-center gap-1 font-medium text-[var(--kala-danger)] hover:underline"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Gagal simpan, coba lagi</span>
              </button>
            ) : (
              <span className="text-[var(--kala-text-muted)]">Simpan otomatis aktif</span>
            )}
          </div>
        </div>
      </div>

      {checklistRows.length > 0 ? (
        <section
          aria-label="Daftar ceklis cepat"
          className="flex flex-col gap-2 border-t border-[var(--kala-border)] pt-4"
        >
          <h2 className="text-xs font-semibold tracking-wide text-[var(--kala-text-muted)] uppercase">
            Ceklis Hari Ini
          </h2>
          <ul className="flex flex-col gap-1.5">
            {checklistRows.map((row) => (
              <li key={row.lineIndex}>
                <label className="flex min-h-[44px] items-center gap-3 rounded-lg px-2 py-1.5 hover:bg-[var(--kala-surface)]">
                  <input
                    type="checkbox"
                    checked={row.checked}
                    onChange={() => toggleChecklistLine(row.lineIndex)}
                    className="h-4 w-4 accent-[var(--kala-accent)]"
                  />
                  <span
                    className={cn(
                      'text-sm text-[var(--kala-text)]',
                      row.checked && 'line-through text-[var(--kala-text-muted)]',
                    )}
                  >
                    {row.text || '(Tanpa teks)'}
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {detectedTags.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-[var(--kala-text-muted)]">Tagar di catatan ini:</span>
          {detectedTags.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => onSelectTag(tag)}
              className="inline-flex min-h-[36px] items-center rounded-lg border border-[var(--kala-border)] bg-[var(--kala-surface)] px-2.5 text-xs font-medium text-[var(--kala-accent)] hover:border-[var(--kala-accent)]"
            >
              #{tag}
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
