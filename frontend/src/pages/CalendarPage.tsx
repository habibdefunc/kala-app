import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Flame, Pin, Shuffle, Trophy } from 'lucide-react';
import { buildNoteDatePath, ROUTES } from '@/config/routes';
import {
  formatLongDate,
  formatMonthLabel,
  getMonthKey,
  getTodayDateString,
} from '@/utils/date';
import { getMoodMeta, MOOD_OPTIONS } from '@/config/mood';
import { getStreakTierStyle } from '@/config/streak';
import { useCalendarMonth, useSearchNotes, useStreak } from '@/features/hooks/useNotes';
import { AppShell } from '@/components/layout/AppShell';
import { MiniCalendar } from '@/features/components/MiniCalendar';
import { Button } from '@/components/ui/Button';
import { StateView } from '@/components/common/StateView';
import type { MoodType } from '@/features/types/note.types';

export function CalendarPage() {
  const navigate = useNavigate();
  const today = getTodayDateString();
  const [monthKey, setMonthKey] = useState(() => getMonthKey(today));

  const calendarQuery = useCalendarMonth(monthKey);
  const streakQuery = useStreak();
  const recentNotesQuery = useSearchNotes({ page: 1, size: 50 }, true);

  const days = useMemo(() => calendarQuery.data ?? [], [calendarQuery.data]);
  const filledDays = useMemo(() => days.filter((d) => d.has_content), [days]);
  const currentStreak = streakQuery.data?.current_streak ?? 0;
  const streakAppearance = getStreakTierStyle(currentStreak);

  const moodSummary = useMemo(() => {
    const counts = new Map<MoodType, number>();
    for (const day of days) {
      if (day.mood) {
        counts.set(day.mood, (counts.get(day.mood) ?? 0) + 1);
      }
    }
    const items = MOOD_OPTIONS.map((opt) => ({
      ...opt,
      count: counts.get(opt.value) ?? 0,
    })).filter((item) => item.count > 0);
    const total = items.reduce((sum, item) => sum + item.count, 0);
    return { items, total };
  }, [days]);

  const randomPoolDates = useMemo(() => {
    const fromSearch = (recentNotesQuery.data?.data ?? [])
      .filter((n) => Boolean(n.snippet?.trim()))
      .map((n) => n.note_date);
    if (fromSearch.length > 0) return Array.from(new Set(fromSearch));
    return filledDays.map((d) => d.note_date);
  }, [recentNotesQuery.data, filledDays]);

  const openDate = (dateKey: string) => {
    if (dateKey === today) {
      navigate(ROUTES.HOME);
    } else {
      navigate(buildNoteDatePath(dateKey));
    }
  };

  const handleOpenRandomNote = () => {
    if (randomPoolDates.length === 0) return;
    const randomIndex = Math.floor(Math.random() * randomPoolDates.length);
    openDate(randomPoolDates[randomIndex]);
  };

  return (
    <AppShell title="Kalender">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-extrabold tracking-tight text-[var(--kala-text)] sm:text-2xl">
              Kalender Catatan
            </h1>
            <p className="mt-0.5 text-sm text-[var(--kala-text-muted)]">
              Pilih tanggal untuk membaca atau menulis catatan harianmu.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="sm"
              onClick={handleOpenRandomNote}
              disabled={randomPoolDates.length === 0}
              aria-label={
                randomPoolDates.length === 0
                  ? 'Belum ada catatan untuk dibuka acak'
                  : 'Buka satu catatan lama secara acak'
              }
            >
              <Shuffle className="h-4 w-4 text-[var(--kala-accent)]" aria-hidden="true" />
              <span>Kenangan Acak</span>
            </Button>
            <Button variant="primary" size="sm" onClick={() => openDate(today)}>
              <CalendarDays className="h-4 w-4" aria-hidden="true" />
              <span>Hari Ini</span>
            </Button>
          </div>
        </div>

        <section aria-label="Ringkasan streak" className="grid grid-cols-2 gap-3">
          <div className="kala-card-sm flex items-center gap-3 rounded-[4px] p-4">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-accent-soft)] text-[var(--kala-accent-soft-text)]">
              <Flame
                className="h-5 w-5"
                style={{ color: streakAppearance.color }}
                fill={streakAppearance.fill}
                aria-hidden="true"
              />
            </span>
            <div>
              <p className="font-kala-mono text-[11px] font-semibold uppercase text-[var(--kala-text-muted)]">
                Streak Aktif
              </p>
              <p className="text-lg font-extrabold text-[var(--kala-text)]">
                {currentStreak}{' '}
                <span className="text-xs font-medium text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
          </div>

          <div className="kala-card-sm flex items-center gap-3 rounded-[4px] p-4">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-accent-soft)] text-[var(--kala-accent-soft-text)]">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="font-kala-mono text-[11px] font-semibold uppercase text-[var(--kala-text-muted)]">
                Terpanjang
              </p>
              <p className="text-lg font-extrabold text-[var(--kala-text)]">
                {streakQuery.data?.longest_streak ?? 0}{' '}
                <span className="text-xs font-medium text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
          </div>
        </section>

        <section className="kala-card rounded-[4px] p-4 sm:p-5">
          {calendarQuery.isError ? (
            <StateView
              kind="error"
              title="Gagal memuat kalender"
              description={calendarQuery.error?.message}
              actionLabel="Coba lagi"
              onAction={() => calendarQuery.refetch()}
            />
          ) : (
            <MiniCalendar
              monthKey={monthKey}
              selectedDate={today}
              days={days}
              isLoading={calendarQuery.isFetching}
              onMonthChange={setMonthKey}
              onSelectDate={openDate}
            />
          )}
        </section>

        {moodSummary.total > 0 ? (
          <section
            aria-label={`Ringkasan mood ${formatMonthLabel(monthKey)}`}
            className="kala-card-sm flex flex-col gap-3 rounded-[4px] p-4"
          >
            <h2 className="font-kala-mono text-xs font-semibold uppercase tracking-wide text-[var(--kala-text)]">
              Ringkasan Mood {formatMonthLabel(monthKey)}
            </h2>

            <div
              className="flex h-3.5 w-full overflow-hidden rounded-[2px] border-2 border-[var(--kala-border)] bg-[var(--kala-surface)]"
              role="img"
              aria-label={moodSummary.items.map((m) => `${m.label} ${m.count} hari`).join(', ')}
            >
              {moodSummary.items.map((item) => (
                <div
                  key={item.value}
                  style={{
                    width: `${(item.count / moodSummary.total) * 100}%`,
                    backgroundColor: item.colorVar,
                  }}
                  title={`${item.label}: ${item.count} hari`}
                  className="h-full"
                />
              ))}
            </div>

            <div className="flex flex-wrap gap-2">
              {moodSummary.items.map((item) => (
                <span
                  key={item.value}
                  className="inline-flex items-center gap-1.5 rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-2.5 py-1.5 text-xs font-bold text-[var(--kala-text)]"
                >
                  <span style={{ color: item.colorVar }} className="inline-flex">
                    <item.Icon className="h-3.5 w-3.5" aria-hidden={true} />
                  </span>
                  <span>{item.label}</span>
                  <span className="font-kala-mono text-[11px] text-[var(--kala-text-muted)]">
                    ({item.count})
                  </span>
                </span>
              ))}
            </div>
          </section>
        ) : null}

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between border-b-2 border-[var(--kala-border)] pb-2">
            <h2 className="font-kala-mono text-xs font-semibold uppercase tracking-wide text-[var(--kala-text)]">
              Tercatat di {formatMonthLabel(monthKey)}
            </h2>
            <span className="font-kala-mono text-xs font-semibold text-[var(--kala-text-muted)]">
              {filledDays.length} hari
            </span>
          </div>

          {calendarQuery.isLoading ? (
            <StateView kind="loading" title="Memuat daftar hari tercatat..." />
          ) : filledDays.length === 0 ? (
            <StateView
              kind="empty"
              title={`Belum ada catatan di ${formatMonthLabel(monthKey)}`}
              description="Klik salah satu tanggal di kalender atau tombol Hari Ini untuk mulai menulis."
              actionLabel="Tulis catatan hari ini"
              onAction={() => openDate(today)}
            />
          ) : (
            <ul className="flex flex-col gap-2">
              {[...filledDays].reverse().map((day) => {
                const moodMeta = getMoodMeta(day.mood);
                return (
                  <li key={day.note_date}>
                    <button
                      type="button"
                      onClick={() => openDate(day.note_date)}
                      className="kala-press flex min-h-[52px] w-full items-center justify-between gap-3 rounded-[4px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-4 py-3 text-left hover:bg-[var(--kala-surface)]"
                    >
                      <span className="text-sm font-bold text-[var(--kala-text)]">
                        {formatLongDate(day.note_date)}
                      </span>
                      <div className="flex items-center gap-2.5">
                        {moodMeta ? (
                          <span
                            className="inline-flex items-center gap-1 text-xs font-medium"
                            style={{ color: moodMeta.colorVar }}
                          >
                            <moodMeta.Icon className="h-4 w-4" aria-hidden={true} />
                            <span>{moodMeta.label}</span>
                          </span>
                        ) : null}
                        {day.is_pinned ? (
                          <Pin
                            className="h-4 w-4 text-[var(--kala-accent)]"
                            aria-label="Catatan penting"
                          />
                        ) : null}
                      </div>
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
