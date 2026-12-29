import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Hash, Pin, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { buildNoteDatePath, ROUTES } from '@/config/routes';
import { formatLongDate, getTodayDateString, isValidDateString } from '@/utils/date';
import {
  extractInlineTags,
  parseSearchContentBlocks,
  splitNoteEntries,
} from '@/utils/note-entries';
import { getMoodMeta, MOOD_OPTIONS } from '@/config/mood';
import {
  useNoteByDate,
  useSearchNotes,
  useTags,
  useToggleChecklistInNote,
} from '@/features/hooks/useNotes';
import { AppShell } from '@/components/layout/AppShell';
import { StateView } from '@/components/common/StateView';
import { FormattedText } from '@/components/common/FormattedText';
import { Pagination } from '@/components/ui/Pagination';
import type { DailyNoteSummary, MoodType, NotesFilterParams } from '@/features/types/note.types';

const PAGE_SIZE = 5;

interface SplitSearchCard {
  key: string;
  note_date: string;
  entryIndex: number;
  text: string;
  mood: MoodType | null;
  is_pinned: boolean;
  tags: string[];
}

function expandNotesToCards(
  notes: DailyNoteSummary[],
  query: string,
  tag: string,
): SplitSearchCard[] {
  const normalizedQuery = query.trim().toLowerCase();
  const normalizedTag = tag.trim().toLowerCase();
  const cards: SplitSearchCard[] = [];

  for (const item of notes) {
    const parts = splitNoteEntries(item.snippet || '');
    const expandedForDay: SplitSearchCard[] = parts.map((text, idx) => {
      const inlineTags = extractInlineTags(text);
      return {
        key: `${item.id}-${idx}`,
        note_date: item.note_date,
        entryIndex: idx,
        text,
        mood: item.mood,
        is_pinned: item.is_pinned,
        tags: parts.length > 1 ? inlineTags : inlineTags.length > 0 ? inlineTags : item.tags,
      };
    });

    const filteredForDay = expandedForDay.filter((card) => {
      const matchesQuery =
        !normalizedQuery || card.text.toLowerCase().includes(normalizedQuery);
      const matchesTag =
        !normalizedTag ||
        card.tags.includes(normalizedTag) ||
        card.text.toLowerCase().includes(`#${normalizedTag}`);
      return matchesQuery && matchesTag;
    });

    if (filteredForDay.length > 0) {
      cards.push(...filteredForDay);
    } else {
      cards.push(...expandedForDay);
    }
  }

  return cards;
}

export function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayDateString();

  const toggleChecklistMutation = useToggleChecklistInNote();
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') ?? '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') ?? '');
  const [pinnedOnly, setPinnedOnly] = useState(searchParams.get('pinned') === 'true');
  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>(
    (searchParams.get('mood') as MoodType) || undefined,
  );
  const initialDateParam = searchParams.get('date') ?? '';
  const [selectedDate, setSelectedDate] = useState(
    isValidDateString(initialDateParam) ? initialDateParam : '',
  );
  const [currentPage, setCurrentPage] = useState(1);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(queryText.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [queryText]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedQuery, selectedTag, pinnedOnly, selectedMood, selectedDate]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery) next.set('q', debouncedQuery);
    if (selectedTag) next.set('tag', selectedTag);
    if (pinnedOnly) next.set('pinned', 'true');
    if (selectedMood) next.set('mood', selectedMood);
    if (selectedDate) next.set('date', selectedDate);
    setSearchParams(next, { replace: true });
  }, [debouncedQuery, selectedTag, pinnedOnly, selectedMood, selectedDate, setSearchParams]);

  const filterParams: NotesFilterParams = {
    q: debouncedQuery || undefined,
    tag: selectedTag || undefined,
    pinned: pinnedOnly ? true : undefined,
    mood: selectedMood,
    page: 1,
    size: 50,
  };

  const isDateFiltered = isValidDateString(selectedDate);
  const searchQuery = useSearchNotes(filterParams, !isDateFiltered);
  const dateNoteQuery = useNoteByDate(isDateFiltered ? selectedDate : '');
  const tagsQuery = useTags();

  const rawItems = useMemo<DailyNoteSummary[]>(() => {
    if (isDateFiltered) {
      const note = dateNoteQuery.data;
      if (!note || !note.exists || !note.id) return [];
      if (pinnedOnly && !note.is_pinned) return [];
      if (selectedMood && note.mood !== selectedMood) return [];
      return [
        {
          id: note.id,
          note_date: note.note_date,
          snippet: note.content,
          mood: note.mood,
          is_pinned: note.is_pinned,
          tags: note.tags,
          updated_at: note.updated_at ?? '',
        },
      ];
    }
    return searchQuery.data?.data ?? [];
  }, [isDateFiltered, dateNoteQuery.data, pinnedOnly, selectedMood, searchQuery.data]);

  const cards = useMemo(() => {
    const expanded = expandNotesToCards(rawItems, debouncedQuery, selectedTag);
    if (isDateFiltered && (debouncedQuery || selectedTag)) {
      const q = debouncedQuery.trim().toLowerCase();
      const t = selectedTag.trim().toLowerCase();
      return expanded.filter((card) => {
        const okQ = !q || card.text.toLowerCase().includes(q);
        const okT = !t || card.tags.includes(t) || card.text.toLowerCase().includes(`#${t}`);
        return okQ && okT;
      });
    }
    return expanded;
  }, [rawItems, debouncedQuery, selectedTag, isDateFiltered]);

  const isLoadingResults = isDateFiltered ? dateNoteQuery.isLoading : searchQuery.isLoading;
  const isErrorResults = isDateFiltered ? dateNoteQuery.isError : searchQuery.isError;
  const errorMessage = isDateFiltered ? dateNoteQuery.error?.message : searchQuery.error?.message;
  const refetchResults = () => (isDateFiltered ? dateNoteQuery.refetch() : searchQuery.refetch());

  const totalPages = Math.max(1, Math.ceil(cards.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedCards = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return cards.slice(start, start + PAGE_SIZE);
  }, [cards, safePage]);

  const tags = tagsQuery.data ?? [];
  const hasAnyFilter = Boolean(
    debouncedQuery || selectedTag || pinnedOnly || selectedMood || selectedDate,
  );

  const openDate = (dateKey: string) => {
    if (dateKey === today) {
      navigate(ROUTES.HOME);
    } else {
      navigate(buildNoteDatePath(dateKey));
    }
  };

  const handleToggleChecklist = (
    card: SplitSearchCard,
    checklistIdx: number,
    label: string,
  ) => {
    const busyKey = `${card.key}-${checklistIdx}`;
    if (togglingKey || toggleChecklistMutation.isPending) return;
    setTogglingKey(busyKey);

    toggleChecklistMutation.mutate(
      {
        noteDate: card.note_date,
        entryIndex: card.entryIndex,
        checklistIdx,
        label,
      },
      {
        onSettled: () => setTogglingKey(null),
      },
    );
  };

  return (
    <AppShell title="Cari">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-xl font-extrabold tracking-tight text-[var(--kala-text)] sm:text-2xl">
            Cari & Saring Catatan
          </h1>
          <p className="mt-0.5 text-sm text-[var(--kala-text-muted)]">
            Temukan catatan lama lewat kata kunci, tagar, pin penting, atau mood.
          </p>
        </div>

        <div className="kala-card-sm flex items-center gap-2 rounded-[4px] px-3.5 focus-within:border-[var(--kala-accent)]">
          <Search className="h-4 w-4 shrink-0 text-[var(--kala-text-muted)]" aria-hidden="true" />
          <label htmlFor="search-notes-page-input" className="sr-only">
            Cari catatan berdasarkan kata kunci
          </label>
          <input
            id="search-notes-page-input"
            type="search"
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Ketik kata kunci (misal: 50rb, ayam, ide)..."
            className="min-h-[48px] flex-1 bg-transparent text-sm text-[var(--kala-text)] placeholder:text-[var(--kala-text-muted)] focus:outline-none"
          />
          {queryText ? (
            <button
              type="button"
              onClick={() => setQueryText('')}
              aria-label="Hapus kata kunci"
              className="inline-flex h-10 w-10 items-center justify-center rounded-[3px] text-[var(--kala-text-muted)] hover:bg-[var(--kala-surface)]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            aria-pressed={pinnedOnly}
            onClick={() => setPinnedOnly((prev) => !prev)}
            className={cn(
              'kala-press inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] border-2 px-3 text-xs font-bold',
              pinnedOnly
                ? 'border-[var(--kala-border)] bg-[var(--kala-highlight)] text-[var(--kala-highlight-text)]'
                : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text-muted)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)]',
            )}
          >
            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Catatan Penting</span>
          </button>

          <select
            aria-label="Filter berdasarkan mood"
            value={selectedMood ?? ''}
            onChange={(e) => setSelectedMood((e.target.value || undefined) as MoodType | undefined)}
            className="min-h-[44px] rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3 text-xs font-bold text-[var(--kala-text)] shadow-[2px_2px_0_0_var(--kala-shadow-color)]"
          >
            <option value="">Semua mood</option>
            {MOOD_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          <input
            type="date"
            aria-label="Filter berdasarkan tanggal"
            value={selectedDate}
            onChange={(e) => setSelectedDate(e.target.value)}
            className="min-h-[44px] rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3 text-xs font-bold text-[var(--kala-text)] shadow-[2px_2px_0_0_var(--kala-shadow-color)]"
          />

          {hasAnyFilter ? (
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setDebouncedQuery('');
                setSelectedTag('');
                setPinnedOnly(false);
                setSelectedMood(undefined);
                setSelectedDate('');
              }}
              className="ml-auto inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-[var(--kala-accent)] hover:underline"
            >
              Reset filter
            </button>
          ) : null}
        </div>

        {tags.length > 0 ? (
          <section aria-label="Daftar tagar" className="flex flex-col gap-2">
            <p className="font-kala-mono text-xs font-semibold uppercase tracking-wide text-[var(--kala-text-muted)]">
              Tagar kamu
            </p>
            <div className="flex flex-wrap gap-2">
              {tags.map((item) => {
                const isActive = selectedTag === item.name;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedTag(isActive ? '' : item.name)}
                    className={cn(
                      'kala-press font-kala-mono inline-flex min-h-[38px] items-center gap-1 rounded-[3px] border-2 px-2.5 text-xs font-semibold',
                      isActive
                        ? 'border-[var(--kala-border)] bg-[var(--kala-accent-soft)] text-[var(--kala-accent-soft-text)]'
                        : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text)] hover:bg-[var(--kala-surface)]',
                    )}
                  >
                    <Hash className="h-3 w-3 text-[var(--kala-accent)]" aria-hidden="true" />
                    <span>{item.name}</span>
                    <span className="text-[var(--kala-text-muted)]">({item.note_count})</span>
                  </button>
                );
              })}
            </div>
          </section>
        ) : null}

        <section aria-label="Hasil pencarian catatan" className="flex flex-col gap-2.5 pt-1">
          {isLoadingResults ? (
            <StateView kind="loading" title="Mencari catatan..." />
          ) : isErrorResults ? (
            <StateView
              kind="error"
              title="Pencarian gagal"
              description={errorMessage}
              actionLabel="Coba lagi"
              onAction={refetchResults}
            />
          ) : cards.length === 0 ? (
            <StateView
              kind="empty"
              title={hasAnyFilter ? 'Tidak ada catatan yang cocok' : 'Belum ada catatan tersimpan'}
              description={
                hasAnyFilter
                  ? 'Coba ubah kata kunci atau lepas sebagian filter di atas.'
                  : 'Mulai tulis catatan pertamamu hari ini agar bisa dicari lagi nanti.'
              }
              actionLabel={!hasAnyFilter ? 'Tulis catatan hari ini' : undefined}
              onAction={!hasAnyFilter ? () => openDate(today) : undefined}
            />
          ) : (
            <>
              <ul className="flex flex-col gap-3">
                {paginatedCards.map((card) => {
                  const moodMeta = getMoodMeta(card.mood);
                  const blocks = parseSearchContentBlocks(card.text || '');

                  return (
                    <li
                      key={card.key}
                      className="kala-card-sm flex flex-col gap-2 rounded-[4px] p-4"
                    >
                      <button
                        type="button"
                        onClick={() => openDate(card.note_date)}
                        className="group flex w-full items-center justify-between gap-2 text-left"
                      >
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-[var(--kala-text)] group-hover:text-[var(--kala-accent)] group-hover:underline">
                          <span>{formatLongDate(card.note_date)}</span>
                          <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        </span>
                        <div className="flex shrink-0 items-center gap-2">
                          {moodMeta ? (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-medium"
                              style={{ color: moodMeta.colorVar }}
                            >
                              <moodMeta.Icon className="h-3.5 w-3.5" aria-hidden={true} />
                              <span>{moodMeta.label}</span>
                            </span>
                          ) : null}
                          {card.is_pinned ? (
                            <Pin
                              className="h-3.5 w-3.5 text-[var(--kala-accent)]"
                              aria-label="Catatan penting"
                            />
                          ) : null}
                        </div>
                      </button>

                      <div className="space-y-1 text-sm leading-relaxed text-[var(--kala-text-muted)]">
                        {blocks.length === 0 ? (
                          <p>(Catatan kosong)</p>
                        ) : (
                          blocks.map((block, idx) => {
                            if (block.kind === 'checklist') {
                              const busyKey = `${card.key}-${block.checklistIdx}`;
                              return (
                                <label
                                  key={idx}
                                  className="flex min-h-[36px] items-center gap-2.5 rounded-[3px] px-1 py-0.5 text-[var(--kala-text)] hover:bg-[var(--kala-surface)]/70"
                                >
                                  <input
                                    type="checkbox"
                                    checked={block.checked}
                                    disabled={togglingKey === busyKey}
                                    onChange={() =>
                                      handleToggleChecklist(
                                        card,
                                        block.checklistIdx,
                                        block.label,
                                      )
                                    }
                                    className="h-4 w-4 shrink-0 accent-[var(--kala-accent)]"
                                  />
                                  <span
                                    className={cn(
                                      block.checked &&
                                        'line-through text-[var(--kala-text-muted)]',
                                    )}
                                  >
                                    {block.label ? (
                                      <FormattedText text={block.label} />
                                    ) : (
                                      '(Tanpa teks)'
                                    )}
                                  </span>
                                </label>
                              );
                            }

                            return (
                              <p key={idx} className="whitespace-pre-wrap break-words">
                                <FormattedText text={block.text} />
                              </p>
                            );
                          })
                        )}
                      </div>

                      {card.tags.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1.5 border-t border-[var(--kala-border-subtle)] pt-2">
                          {card.tags.map((t) => (
                            <button
                              key={t}
                              type="button"
                              onClick={() => setSelectedTag(t)}
                              className="font-kala-mono rounded-[2px] border border-[var(--kala-border)] bg-[var(--kala-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--kala-accent)] hover:bg-[var(--kala-accent-soft)] hover:text-[var(--kala-accent-soft-text)]"
                            >
                              #{t}
                            </button>
                          ))}
                        </div>
                      ) : null}
                    </li>
                  );
                })}
              </ul>

              <Pagination
                currentPage={safePage}
                totalPages={totalPages}
                totalItems={cards.length}
                pageSize={PAGE_SIZE}
                onPageChange={setCurrentPage}
                className="mt-2"
              />
            </>
          )}
        </section>
      </div>
    </AppShell>
  );
}
