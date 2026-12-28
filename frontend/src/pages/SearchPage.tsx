import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Hash, Pin, Search, X } from 'lucide-react';
import { cn } from '@/lib/cn';
import { buildNoteDatePath, ROUTES } from '@/config/routes';
import { formatLongDate, getTodayDateString } from '@/utils/date';
import { getMoodMeta, MOOD_OPTIONS } from '@/config/mood';
import { useSearchNotes, useTags } from '@/features/hooks/useNotes';
import { AppShell } from '@/components/layout/AppShell';
import { StateView } from '@/components/common/StateView';
import type { MoodType, NotesFilterParams } from '@/features/types/note.types';

export function SearchPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const today = getTodayDateString();

  const [queryText, setQueryText] = useState(searchParams.get('q') ?? '');
  const [debouncedQuery, setDebouncedQuery] = useState(searchParams.get('q') ?? '');
  const [selectedTag, setSelectedTag] = useState(searchParams.get('tag') ?? '');
  const [pinnedOnly, setPinnedOnly] = useState(searchParams.get('pinned') === 'true');
  const [selectedMood, setSelectedMood] = useState<MoodType | undefined>(
    (searchParams.get('mood') as MoodType) || undefined,
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(queryText.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [queryText]);

  useEffect(() => {
    const next = new URLSearchParams();
    if (debouncedQuery) next.set('q', debouncedQuery);
    if (selectedTag) next.set('tag', selectedTag);
    if (pinnedOnly) next.set('pinned', 'true');
    if (selectedMood) next.set('mood', selectedMood);
    setSearchParams(next, { replace: true });
  }, [debouncedQuery, selectedTag, pinnedOnly, selectedMood, setSearchParams]);

  const filterParams: NotesFilterParams = {
    q: debouncedQuery || undefined,
    tag: selectedTag || undefined,
    pinned: pinnedOnly ? true : undefined,
    mood: selectedMood,
    page: 1,
    size: 20,
  };

  const searchQuery = useSearchNotes(filterParams, true);
  const tagsQuery = useTags();

  const items = searchQuery.data?.data ?? [];
  const tags = tagsQuery.data ?? [];
  const hasAnyFilter = Boolean(debouncedQuery || selectedTag || pinnedOnly || selectedMood);

  const openDate = (dateKey: string) => {
    if (dateKey === today) {
      navigate(ROUTES.HOME);
    } else {
      navigate(buildNoteDatePath(dateKey));
    }
  };

  return (
    <AppShell title="Cari">
      <div className="flex flex-col gap-5">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[var(--kala-text)] sm:text-2xl">
            Cari & Saring Catatan
          </h1>
          <p className="mt-0.5 text-sm text-[var(--kala-text-muted)]">
            Temukan catatan lama lewat kata kunci, tagar, pin penting, atau mood.
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3.5 focus-within:border-[var(--kala-accent)]">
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
              className="inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--kala-text-muted)] hover:bg-[var(--kala-surface)]"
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
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-3 text-xs font-medium transition-colors',
              pinnedOnly
                ? 'border-[var(--kala-accent)] bg-[var(--kala-accent-soft)] text-[var(--kala-text)]'
                : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text-muted)] hover:text-[var(--kala-text)]',
            )}
          >
            <Pin className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Catatan Penting</span>
          </button>

          <select
            aria-label="Filter berdasarkan mood"
            value={selectedMood ?? ''}
            onChange={(e) => setSelectedMood((e.target.value || undefined) as MoodType | undefined)}
            className="min-h-[44px] rounded-lg border border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3 text-xs font-medium text-[var(--kala-text)]"
          >
            <option value="">Semua mood</option>
            {MOOD_OPTIONS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>

          {hasAnyFilter ? (
            <button
              type="button"
              onClick={() => {
                setQueryText('');
                setDebouncedQuery('');
                setSelectedTag('');
                setPinnedOnly(false);
                setSelectedMood(undefined);
              }}
              className="ml-auto inline-flex min-h-[44px] items-center px-2 text-xs font-semibold text-[var(--kala-accent)] hover:underline"
            >
              Reset filter
            </button>
          ) : null}
        </div>

        {tags.length > 0 ? (
          <section aria-label="Daftar tagar" className="flex flex-col gap-2">
            <p className="text-xs font-semibold text-[var(--kala-text-muted)]">Tagar kamu</p>
            <div className="flex flex-wrap gap-1.5">
              {tags.map((item) => {
                const isActive = selectedTag === item.name;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isActive}
                    onClick={() => setSelectedTag(isActive ? '' : item.name)}
                    className={cn(
                      'inline-flex min-h-[38px] items-center gap-1 rounded-lg border px-2.5 text-xs font-medium transition-colors',
                      isActive
                        ? 'border-[var(--kala-accent)] bg-[var(--kala-accent-soft)] text-[var(--kala-accent)]'
                        : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text)] hover:border-[var(--kala-accent)]',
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
          {searchQuery.isLoading ? (
            <StateView kind="loading" title="Mencari catatan..." />
          ) : searchQuery.isError ? (
            <StateView
              kind="error"
              title="Pencarian gagal"
              description={searchQuery.error?.message}
              actionLabel="Coba lagi"
              onAction={() => searchQuery.refetch()}
            />
          ) : items.length === 0 ? (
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
            <ul className="flex flex-col gap-2.5">
              {items.map((item) => {
                const moodMeta = getMoodMeta(item.mood);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => openDate(item.note_date)}
                      className="flex w-full flex-col gap-1.5 rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-4 text-left transition-colors hover:border-[var(--kala-accent)]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-[var(--kala-text)]">
                          {formatLongDate(item.note_date)}
                        </span>
                        <div className="flex items-center gap-2">
                          {moodMeta ? (
                            <span
                              className="inline-flex items-center gap-1 text-xs font-medium"
                              style={{ color: moodMeta.colorVar }}
                            >
                              <moodMeta.Icon className="h-3.5 w-3.5" aria-hidden={true} />
                              <span>{moodMeta.label}</span>
                            </span>
                          ) : null}
                          {item.is_pinned ? (
                            <Pin
                              className="h-3.5 w-3.5 text-[var(--kala-accent)]"
                              aria-label="Catatan penting"
                            />
                          ) : null}
                        </div>
                      </div>
                      <p className="line-clamp-2 text-sm leading-relaxed text-[var(--kala-text-muted)]">
                        {item.snippet || '(Catatan kosong)'}
                      </p>
                      {item.tags.length > 0 ? (
                        <div className="mt-1 flex flex-wrap gap-1.5">
                          {item.tags.map((t) => (
                            <span
                              key={t}
                              className="rounded bg-[var(--kala-surface)] px-2 py-0.5 text-[11px] font-medium text-[var(--kala-accent)]"
                            >
                              #{t}
                            </span>
                          ))}
                        </div>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </AppShell>
  );
}
