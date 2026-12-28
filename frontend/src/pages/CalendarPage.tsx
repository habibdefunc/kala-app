import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CalendarDays, Flame, Pin, Trophy } from 'lucide-react';
import { buildNoteDatePath, ROUTES } from '@/config/routes';
import {
  formatLongDate,
  formatMonthLabel,
  getMonthKey,
  getTodayDateString,
} from '@/utils/date';
import { getMoodMeta } from '@/config/mood';
import { useCalendarMonth, useStreak } from '@/features/hooks/useNotes';
import { AppShell } from '@/components/layout/AppShell';
import { MiniCalendar } from '@/features/components/MiniCalendar';
import { Button } from '@/components/ui/Button';
import { StateView } from '@/components/common/StateView';

export function CalendarPage() {
  const navigate = useNavigate();
  const today = getTodayDateString();
  const [monthKey, setMonthKey] = useState(() => getMonthKey(today));

  const calendarQuery = useCalendarMonth(monthKey);
  const streakQuery = useStreak();

  const days = calendarQuery.data ?? [];
  const filledDays = days.filter((d) => d.has_content);

  const openDate = (dateKey: string) => {
    if (dateKey === today) {
      navigate(ROUTES.HOME);
    } else {
      navigate(buildNoteDatePath(dateKey));
    }
  };

  return (
    <AppShell title="Kalender">
      <div className="flex flex-col gap-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-[var(--kala-text)] sm:text-2xl">
              Kalender Catatan
            </h1>
            <p className="mt-0.5 text-sm text-[var(--kala-text-muted)]">
              Pilih tanggal untuk membaca atau menulis catatan harianmu.
            </p>
          </div>
          <Button variant="primary" size="sm" onClick={() => openDate(today)}>
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span>Hari Ini</span>
          </Button>
        </div>

        <section aria-label="Ringkasan streak" className="grid grid-cols-2 gap-3">
          <div className="flex items-center gap-3 rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-4">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--kala-accent-soft)] text-[var(--kala-accent)]">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs text-[var(--kala-text-muted)]">Streak Aktif</p>
              <p className="text-lg font-bold text-[var(--kala-text)]">
                {streakQuery.data?.current_streak ?? 0}{' '}
                <span className="text-xs font-normal text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-4">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-[var(--kala-surface)] text-[var(--kala-accent)]">
              <Trophy className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs text-[var(--kala-text-muted)]">Streak Terpanjang</p>
              <p className="text-lg font-bold text-[var(--kala-text)]">
                {streakQuery.data?.longest_streak ?? 0}{' '}
                <span className="text-xs font-normal text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-4 sm:p-5">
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

        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--kala-text)]">
              Tercatat di {formatMonthLabel(monthKey)}
            </h2>
            <span className="text-xs text-[var(--kala-text-muted)]">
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
                      className="flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] px-4 py-3 text-left transition-colors hover:border-[var(--kala-accent)]"
                    >
                      <span className="text-sm font-medium text-[var(--kala-text)]">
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
