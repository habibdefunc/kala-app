import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bold,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Clock,
  Hash,
  Italic,
  LayoutTemplate,
  List,
  ListChecks,
  Pencil,
  Pin,
  Save,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { cn } from '@/lib/cn';
import { buildSearchPath } from '@/config/routes';
import { formatLongDate, getTodayDateString, shiftDateKey } from '@/utils/date';
import {
  evaluateNoteMath,
  extractAmountsExpression,
  formatIndonesianNumber,
} from '@/utils/note-format';
import {
  CHECKLIST_REGEX,
  extractInlineTags,
  parseEntries,
  serializeEntries,
} from '@/utils/note-entries';
import { useDeleteNote, useNoteByDate, useUpsertNote } from '@/features/hooks/useNotes';
import { MoodSelector } from '@/features/components/MoodSelector';
import { QuickCalculatorBar } from '@/features/components/QuickCalculatorBar';
import { Button } from '@/components/ui/Button';
import { StateView } from '@/components/common/StateView';
import { FormattedText } from '@/components/common/FormattedText';
import type { MoodType } from '@/features/types/note.types';

const RECENT_ENTRIES_LIMIT = 3;

const QUICK_TEMPLATES = [
  {
    id: 'targets',
    label: '3 Target Hari Ini',
    body: '**Target Hari Ini**\n[ ] \n[ ] \n[ ] ',
  },
  {
    id: 'expenses',
    label: 'Catatan Pengeluaran',
    body: '**Pengeluaran** #jajan\n• Makan \n• Minum ',
  },
  {
    id: 'reflection',
    label: 'Refleksi Singkat',
    body: '**Hal baik hari ini:** \n**Rencana besok:** ',
  },
] as const;

function getCurrentTimeStamp(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `**${hh}:${mm}** `;
}

interface NoteEditorProps {
  dateKey: string;
  onChangeDate: (nextDateKey: string) => void;
  onSelectTag: (tag: string) => void;
}

export function NoteEditor({ dateKey, onChangeDate, onSelectTag }: NoteEditorProps) {
  const today = getTodayDateString();
  const isToday = dateKey === today;

  const noteQuery = useNoteByDate(dateKey);
  const upsertMutation = useUpsertNote(dateKey);
  const deleteMutation = useDeleteNote(dateKey);

  const [entries, setEntries] = useState<string[]>([]);
  const [draft, setDraft] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [mood, setMood] = useState<MoodType | null>(null);
  const [isPinned, setIsPinned] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [calcExpr, setCalcExpr] = useState('');
  const [templateOpen, setTemplateOpen] = useState(false);

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const calcInputRef = useRef<HTMLInputElement | null>(null);
  const hydratedDateRef = useRef<string | null>(null);

  useEffect(() => {
    hydratedDateRef.current = null;
    setDraft('');
    setEditingIndex(null);
  }, [dateKey]);

  useEffect(() => {
    if (noteQuery.data && hydratedDateRef.current !== dateKey) {
      setEntries(parseEntries(noteQuery.data.content ?? ''));
      setMood(noteQuery.data.mood ?? null);
      setIsPinned(Boolean(noteQuery.data.is_pinned));
      hydratedDateRef.current = dateKey;
    }
  }, [noteQuery.data, dateKey]);

  const persistState = useCallback(
    (
      nextEntries: string[],
      nextMood: MoodType | null,
      nextPinned: boolean,
      options?: { onSuccess?: () => void; successMessage?: string },
    ) => {
      upsertMutation.mutate(
        {
          content: serializeEntries(nextEntries),
          mood: nextMood,
          is_pinned: nextPinned,
        },
        {
          onSuccess: () => {
            setEntries(nextEntries);
            options?.onSuccess?.();
            if (options?.successMessage) {
              toast.success(options.successMessage);
            }
          },
          onError: (err: Error) => {
            toast.error(err.message || 'Gagal menyimpan catatan.');
          },
        },
      );
    },
    [upsertMutation],
  );

  const handleSaveDraft = useCallback(() => {
    const cleaned = draft.trim();
    if (!cleaned || upsertMutation.isPending) return;

    const nextEntries =
      editingIndex !== null
        ? entries.map((item, idx) => (idx === editingIndex ? cleaned : item))
        : [cleaned, ...entries];

    const isEditing = editingIndex !== null;

    persistState(nextEntries, mood, isPinned, {
      successMessage: isEditing ? 'Catatan diperbarui.' : 'Catatan disimpan.',
      onSuccess: () => {
        setDraft('');
        setEditingIndex(null);
      },
    });
  }, [draft, editingIndex, entries, mood, isPinned, persistState, upsertMutation.isPending]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        handleSaveDraft();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [handleSaveDraft]);

  const handleMoodChange = (nextMood: MoodType | null) => {
    setMood(nextMood);
    persistState(entries, nextMood, isPinned);
  };

  const handleTogglePin = () => {
    const nextPinned = !isPinned;
    setIsPinned(nextPinned);
    persistState(entries, mood, nextPinned);
  };

  const handleStartEdit = (index: number) => {
    setEditingIndex(index);
    setDraft(entries[index] ?? '');
    window.requestAnimationFrame(() => {
      textareaRef.current?.focus();
    });
  };

  const handleCancelEdit = () => {
    setEditingIndex(null);
    setDraft('');
  };

  const handleDeleteEntry = (index: number) => {
    const nextEntries = entries.filter((_, idx) => idx !== index);
    if (editingIndex === index) {
      setEditingIndex(null);
      setDraft('');
    }

    if (nextEntries.length === 0 && mood === null && !isPinned && noteQuery.data?.exists) {
      deleteMutation.mutate(undefined, {
        onSuccess: () => setEntries([]),
      });
      return;
    }

    persistState(nextEntries, mood, isPinned, {
      successMessage: 'Catatan dihapus.',
    });
  };

  const handleToggleEntryChecklist = (entryIndex: number, lineIndex: number) => {
    const targetEntry = entries[entryIndex];
    if (targetEntry === undefined) return;
    const lines = targetEntry.split('\n');
    const targetLine = lines[lineIndex];
    if (targetLine === undefined) return;
    const match = targetLine.match(CHECKLIST_REGEX);
    if (!match) return;
    const nextMark = match[2].toLowerCase() === 'x' ? ' ' : 'x';
    lines[lineIndex] = `${match[1]}[${nextMark}] ${match[3]}`;
    const updatedEntry = lines.join('\n');
    const nextEntries = entries.map((item, idx) => (idx === entryIndex ? updatedEntry : item));
    persistState(nextEntries, mood, isPinned);
  };

  const insertSnippet = (snippet: string, inline = false) => {
    const el = textareaRef.current;
    if (!el) {
      const next = draft ? (inline ? `${draft}${snippet}` : `${draft}\n${snippet}`) : snippet;
      setDraft(next);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const needsNewline = !inline && snippet !== '#' && start > 0 && draft[start - 1] !== '\n';
    const insertion = needsNewline ? `\n${snippet}` : snippet;
    const next = `${draft.slice(0, start)}${insertion}${draft.slice(end)}`;
    setDraft(next);

    window.requestAnimationFrame(() => {
      el.focus();
      const cursor = start + insertion.length;
      el.setSelectionRange(cursor, cursor);
    });
  };

  const wrapSelection = (marker: '**' | '*', placeholder: string) => {
    const el = textareaRef.current;
    if (!el) {
      setDraft((prev) => `${prev}${marker}${placeholder}${marker}`);
      return;
    }

    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = draft.slice(start, end);
    const content = selected || placeholder;
    const wrapped = `${marker}${content}${marker}`;
    const next = `${draft.slice(0, start)}${wrapped}${draft.slice(end)}`;
    setDraft(next);

    window.requestAnimationFrame(() => {
      el.focus();
      const innerStart = start + marker.length;
      const innerEnd = innerStart + content.length;
      el.setSelectionRange(innerStart, innerEnd);
    });
  };

  const calcResult = useMemo(() => evaluateNoteMath(calcExpr), [calcExpr]);

  const handleToggleCalc = () => {
    setTemplateOpen(false);
    setCalcOpen((prev) => {
      const next = !prev;
      if (next) {
        const autoExpr = extractAmountsExpression(draft);
        if (autoExpr && !calcExpr.trim()) {
          setCalcExpr(autoExpr);
        }
        window.requestAnimationFrame(() => {
          calcInputRef.current?.focus();
        });
      }
      return next;
    });
  };

  const handleToggleTemplate = () => {
    setCalcOpen(false);
    setTemplateOpen((prev) => !prev);
  };

  const handleApplyTemplate = (body: string) => {
    insertSnippet(body);
    setTemplateOpen(false);
  };

  const handleAppendCalcOperator = (op: string) => {
    const addition = op === '%' ? '%' : ` ${op} `;
    setCalcExpr((prev) => `${prev.trimEnd()}${addition}`);
    window.requestAnimationFrame(() => {
      calcInputRef.current?.focus();
    });
  };

  const handleInsertCalcToNote = () => {
    if (calcResult === null) return;
    const formatted = formatIndonesianNumber(calcResult);
    const trimmedExpr = calcExpr.trim();
    const isFromDraft = Boolean(draft.trim()) && trimmedExpr === extractAmountsExpression(draft);
    const textToInsert = isFromDraft ? `= ${formatted}` : `${trimmedExpr} = ${formatted}`;
    const el = textareaRef.current;
    const needsLeadingSpace =
      el && el.selectionStart > 0 && !/\s/.test(draft[el.selectionStart - 1] ?? '');
    insertSnippet(`${needsLeadingSpace ? ' ' : ''}${textToInsert}`, true);
    setCalcOpen(false);
    setCalcExpr('');
  };

  const allTags = useMemo(() => extractInlineTags(serializeEntries(entries)), [entries]);
  const visibleEntries = useMemo(
    () => entries.slice(0, RECENT_ENTRIES_LIMIT),
    [entries],
  );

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
    <div className="mx-auto flex w-full max-w-[700px] flex-col gap-5 pb-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 flex-1 items-center gap-1 sm:gap-1.5">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeDate(shiftDateKey(dateKey, -1))}
            aria-label="Hari sebelumnya"
            className="shrink-0"
          >
            <ChevronLeft className="h-5 w-5" aria-hidden="true" />
          </Button>
          <div className="min-w-0">
            <h1 className="text-base leading-tight font-extrabold tracking-tight text-[var(--kala-text)] sm:text-2xl">
              {formatLongDate(dateKey)}
            </h1>
            {!isToday ? (
              <button
                type="button"
                onClick={() => onChangeDate(today)}
                className="font-kala-mono text-xs font-semibold text-[var(--kala-accent)] underline-offset-4 hover:underline"
              >
                Kembali ke hari ini
              </button>
            ) : (
              <p className="font-kala-mono text-xs font-semibold uppercase tracking-wide text-[var(--kala-text-muted)]">
                Hari ini
              </p>
            )}
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => onChangeDate(shiftDateKey(dateKey, 1))}
            aria-label="Hari berikutnya"
            className="shrink-0"
          >
            <ChevronRight className="h-5 w-5" aria-hidden="true" />
          </Button>
        </div>

        <Button
          variant={isPinned ? 'primary' : 'secondary'}
          size="sm"
          onClick={handleTogglePin}
          aria-pressed={isPinned}
          aria-label={isPinned ? 'Lepas pin catatan' : 'Tandai catatan penting'}
          className="ml-auto shrink-0"
        >
          <Pin className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{isPinned ? 'Penting' : 'Pin'}</span>
        </Button>
      </div>

      <MoodSelector value={mood} onChange={handleMoodChange} />

      <div className="kala-card flex flex-col rounded-[4px] transition-colors focus-within:border-[var(--kala-accent)]">
        <div
          className="flex flex-wrap items-center gap-1.5 border-b-2 border-[var(--kala-border)] bg-[var(--kala-surface)] px-3 py-2.5 sm:gap-2 sm:px-4"
          role="toolbar"
          aria-label="Alat bantu format catatan"
        >
          <Button
            variant="secondary"
            size="sm"
            onClick={() => wrapSelection('**', 'teks tebal')}
            aria-label="Tebalkan teks (Ctrl+B)"
            title="Tebal (Ctrl+B)"
            className="px-2.5 text-xs"
          >
            <Bold className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
            <span className="hidden sm:inline">Tebal</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => wrapSelection('*', 'teks miring')}
            aria-label="Miringkan teks (Ctrl+I)"
            title="Miring (Ctrl+I)"
            className="px-2.5 text-xs"
          >
            <Italic className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
            <span className="hidden sm:inline">Miring</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => insertSnippet('• ')}
            aria-label="Tambahkan poin daftar"
            className="px-2.5 text-xs sm:px-3"
          >
            <List className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
            <span>Poin</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => insertSnippet('[ ] ')}
            aria-label="Tambahkan kotak centang"
            className="px-2.5 text-xs sm:px-3"
          >
            <ListChecks className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
            <span>Ceklis</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => insertSnippet('#')}
            aria-label="Tambahkan tagar"
            className="px-2.5 text-xs sm:px-3"
          >
            <Hash className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
            <span>Tag</span>
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => insertSnippet(getCurrentTimeStamp())}
            aria-label="Sisipkan jam sekarang"
            className="px-2.5 text-xs sm:px-3"
          >
            <Clock className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
            <span>Jam</span>
          </Button>
          <Button
            variant={templateOpen ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleToggleTemplate}
            aria-expanded={templateOpen}
            aria-label="Pilih template cepat"
            className="px-2.5 text-xs sm:px-3"
          >
            <LayoutTemplate
              className={cn('h-4 w-4', !templateOpen && 'text-[var(--kala-accent)]')}
              aria-hidden="true"
            />
            <span>Template</span>
          </Button>
          <Button
            variant={calcOpen ? 'primary' : 'secondary'}
            size="sm"
            onClick={handleToggleCalc}
            aria-expanded={calcOpen}
            aria-label="Buka kalkulator hitung cepat"
            className="px-2.5 text-xs sm:px-3"
          >
            <Calculator
              className={cn('h-4 w-4', !calcOpen && 'text-[var(--kala-accent)]')}
              aria-hidden="true"
            />
            <span>Hitung</span>
          </Button>
        </div>

        {templateOpen ? (
          <div
            className="flex flex-wrap items-center gap-2 border-b-2 border-[var(--kala-border)] bg-[var(--kala-bg)] px-3 py-2.5 sm:px-4"
            onKeyDown={(e) => {
              if (e.key === 'Escape') setTemplateOpen(false);
            }}
          >
            <span className="font-kala-mono text-[11px] font-semibold uppercase text-[var(--kala-text-muted)]">
              Pilih template:
            </span>
            {QUICK_TEMPLATES.map((tpl) => (
              <button
                key={tpl.id}
                type="button"
                onClick={() => handleApplyTemplate(tpl.body)}
                className="kala-press inline-flex min-h-[38px] items-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3 text-xs font-bold text-[var(--kala-text)] hover:bg-[var(--kala-accent-soft)] hover:text-[var(--kala-accent-soft-text)]"
              >
                {tpl.label}
              </button>
            ))}
          </div>
        ) : null}

        {calcOpen ? (
          <QuickCalculatorBar
            inputRef={calcInputRef}
            expression={calcExpr}
            result={calcResult}
            draftAmountsExpression={extractAmountsExpression(draft)}
            onChangeExpression={setCalcExpr}
            onAppendOperator={handleAppendCalcOperator}
            onInsertToNote={handleInsertCalcToNote}
            onClose={() => setCalcOpen(false)}
          />
        ) : null}

        <label htmlFor="kala-note-textarea" className="sr-only">
          Tulis catatan baru untuk {formatLongDate(dateKey)}
        </label>
        <textarea
          ref={textareaRef}
          id="kala-note-textarea"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'b') {
              e.preventDefault();
              wrapSelection('**', 'teks tebal');
            } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'i') {
              e.preventDefault();
              wrapSelection('*', 'teks miring');
            }
          }}
          placeholder="Tulis catatan baru... misal makan mi 5k, jus 10k #makan, **tebal**, *miring*, atau [ ] ceklis"
          rows={4}
          className="min-h-[120px] w-full resize-y bg-transparent px-4 py-3.5 text-[15px] leading-[1.7] text-[var(--kala-text)] placeholder:text-[var(--kala-text-muted)] focus:outline-none sm:px-5 sm:text-base"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 border-t-2 border-[var(--kala-border)] bg-[var(--kala-surface)]/70 px-3 py-2.5 sm:px-4">
          <div className="font-kala-mono text-xs text-[var(--kala-text-muted)]" aria-live="polite">
            {editingIndex !== null ? (
              <span className="font-semibold text-[var(--kala-accent)]">Sedang mengedit catatan</span>
            ) : draft.trim() ? (
              <span className="font-semibold text-[var(--kala-accent)]">
                Belum disimpan
              </span>
            ) : (
              <span>Ctrl+S atau klik Simpan</span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {editingIndex !== null || draft.length > 0 ? (
              <Button variant="ghost" size="sm" onClick={handleCancelEdit}>
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Batal</span>
              </Button>
            ) : null}
            <Button
              variant="primary"
              size="sm"
              onClick={handleSaveDraft}
              loading={upsertMutation.isPending}
              disabled={!draft.trim()}
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              <span>{editingIndex !== null ? 'Simpan Perubahan' : 'Simpan Catatan'}</span>
            </Button>
          </div>
        </div>
      </div>

      <section aria-label="Daftar catatan terkini" className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[var(--kala-border)] pb-2">
          <h2 className="font-kala-mono text-xs font-semibold uppercase tracking-wide text-[var(--kala-text)]">
            Catatan Terkini
          </h2>
          {allTags.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {allTags.map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => onSelectTag(tag)}
                  className="font-kala-mono rounded-[3px] border border-[var(--kala-border)] bg-[var(--kala-surface)] px-2 py-0.5 text-xs font-semibold text-[var(--kala-accent)] hover:bg-[var(--kala-accent-soft)] hover:text-[var(--kala-accent-soft-text)]"
                >
                  #{tag}
                </button>
              ))}
            </div>
          ) : null}
        </div>

        {entries.length === 0 ? (
          <StateView
            kind="empty"
            title="Belum ada catatan di tanggal ini"
            description="Tulis catatan di kotak atas lalu klik Simpan Catatan untuk menyimpannya di sini."
          />
        ) : (
          <>
            <ul className="flex flex-col gap-3">
              {visibleEntries.map((entry, entryIndex) => {
                const lines = entry.split('\n');
                const entryTags = extractInlineTags(entry);
                const isBeingEdited = editingIndex === entryIndex;

                return (
                  <li
                    key={`${entryIndex}-${entry.slice(0, 24)}`}
                    className={cn(
                      'kala-card-sm rounded-[4px] p-4 transition-colors',
                      isBeingEdited && 'border-[var(--kala-accent)]',
                    )}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 flex-1 space-y-1.5 text-sm leading-relaxed text-[var(--kala-text)]">
                        {lines.map((line, lineIndex) => {
                          const checklistMatch = line.match(CHECKLIST_REGEX);
                          if (checklistMatch) {
                            const checked = checklistMatch[2].toLowerCase() === 'x';
                            return (
                              <label
                                key={lineIndex}
                                className="flex min-h-[36px] items-center gap-2.5 rounded-md py-0.5 hover:bg-[var(--kala-surface)]/60"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() =>
                                    handleToggleEntryChecklist(entryIndex, lineIndex)
                                  }
                                  className="h-4 w-4 shrink-0 accent-[var(--kala-accent)]"
                                />
                                <span
                                  className={cn(
                                    checked && 'line-through text-[var(--kala-text-muted)]',
                                  )}
                                >
                                  {checklistMatch[3] ? (
                                    <FormattedText text={checklistMatch[3]} />
                                  ) : (
                                    '(Tanpa teks)'
                                  )}
                                </span>
                              </label>
                            );
                          }

                          if (!line.trim()) {
                            return <div key={lineIndex} className="h-2" />;
                          }

                          return (
                            <p key={lineIndex} className="whitespace-pre-wrap break-words">
                              <FormattedText text={line} />
                            </p>
                          );
                        })}
                      </div>

                      <div className="flex shrink-0 items-center gap-0.5">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleStartEdit(entryIndex)}
                          aria-label="Edit catatan ini"
                          className="h-9 w-9"
                        >
                          <Pencil className="h-4 w-4" aria-hidden="true" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteEntry(entryIndex)}
                          aria-label="Hapus catatan ini"
                          className="h-9 w-9 hover:text-[var(--kala-danger)]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </Button>
                      </div>
                    </div>

                    {entryTags.length > 0 ? (
                      <div className="mt-3 flex flex-wrap gap-1.5 border-t border-[var(--kala-border-subtle)] pt-2.5">
                        {entryTags.map((tag) => (
                          <button
                            key={tag}
                            type="button"
                            onClick={() => onSelectTag(tag)}
                            className="font-kala-mono inline-flex min-h-[32px] items-center rounded-[3px] border border-[var(--kala-border)] bg-[var(--kala-surface)] px-2 text-xs font-semibold text-[var(--kala-accent)] hover:bg-[var(--kala-accent-soft)] hover:text-[var(--kala-accent-soft-text)]"
                          >
                            #{tag}
                          </button>
                        ))}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>

            <div className="flex justify-end pt-1">
              <Link
                to={buildSearchPath({ date: dateKey })}
                className="kala-press inline-flex min-h-[44px] items-center gap-2 rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3.5 text-xs font-bold text-[var(--kala-text)] hover:bg-[var(--kala-surface)]"
              >
                <Search className="h-3.5 w-3.5 text-[var(--kala-accent)]" aria-hidden="true" />
                <span>Lihat seluruh catatan di Cari</span>
              </Link>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
