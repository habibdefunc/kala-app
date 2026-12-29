import { ChevronLeft, ChevronRight, PenLine } from 'lucide-react';
import { cn } from '@/lib/cn';
import {
  buildCalendarCells,
  formatMonthLabel,
  getTodayDateString,
  shiftMonthKey,
} from '@/utils/date';
import { getMoodMeta } from '@/config/mood';
import type { CalendarDay } from '@/features/types/note.types';

const DAY_HEADERS = ['Sn', 'Sl', 'Rb', 'Km', 'Jm', 'Sb', 'Mg'];

interface MiniCalendarProps {
  monthKey: string;
  selectedDate: string;
  days: CalendarDay[];
  isLoading?: boolean;
  onMonthChange: (nextMonthKey: string) => void;
  onSelectDate: (dateKey: string) => void;
}

export function MiniCalendar({
  monthKey,
  selectedDate,
  days,
  isLoading,
  onMonthChange,
  onSelectDate,
}: MiniCalendarProps) {
  const today = getTodayDateString();
  const cells = buildCalendarCells(monthKey);
  const dayMap = new Map(days.map((d) => [d.note_date, d]));

  return (
    <section aria-label="Kalender bulanan" className="flex flex-col gap-3">
      <div className="flex items-center justify-between border-b-2 border-[var(--kala-border)] pb-2.5">
        <button
          type="button"
          onClick={() => onMonthChange(shiftMonthKey(monthKey, -1))}
          aria-label="Bulan sebelumnya"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border-2 border-transparent text-[var(--kala-text-muted)] hover:border-[var(--kala-border)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="font-kala-mono text-sm font-semibold uppercase tracking-wide text-[var(--kala-text)]">
          {formatMonthLabel(monthKey)}
        </p>
        <button
          type="button"
          onClick={() => onMonthChange(shiftMonthKey(monthKey, 1))}
          aria-label="Bulan berikutnya"
          className="inline-flex h-11 w-11 items-center justify-center rounded-[3px] border-2 border-transparent text-[var(--kala-text-muted)] hover:border-[var(--kala-border)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="font-kala-mono grid grid-cols-7 text-center text-[11px] font-semibold uppercase text-[var(--kala-text-muted)]">
        {DAY_HEADERS.map((label) => (
          <span key={label} className="py-1">
            {label}
          </span>
        ))}
      </div>

      <div className={cn('grid grid-cols-7 gap-1.5', isLoading && 'opacity-70')}>
        {cells.map((cell) => {
          const info = dayMap.get(cell.dateKey);
          const isSelected = cell.dateKey === selectedDate;
          const isToday = cell.dateKey === today;
          const moodMeta = info ? getMoodMeta(info.mood) : null;
          const hasNote = Boolean(info?.has_content);
          const isPrevMonthCell = !cell.isCurrentMonth && cell.dateKey.slice(0, 7) < monthKey;
          const isNextMonthCell = !cell.isCurrentMonth && cell.dateKey.slice(0, 7) > monthKey;

          const handleCellClick = () => {
            if (isPrevMonthCell) {
              onMonthChange(shiftMonthKey(monthKey, -1));
              return;
            }
            if (isNextMonthCell) {
              onMonthChange(shiftMonthKey(monthKey, 1));
              return;
            }
            onSelectDate(cell.dateKey);
          };

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={handleCellClick}
              aria-label={
                isPrevMonthCell
                  ? `Pindah ke bulan sebelumnya (${cell.dateKey})`
                  : isNextMonthCell
                    ? `Pindah ke bulan berikutnya (${cell.dateKey})`
                    : moodMeta
                      ? `Buka catatan ${cell.dateKey}, mood ${moodMeta.label}`
                      : hasNote
                        ? `Buka catatan ${cell.dateKey}, ada catatan`
                        : `Buka catatan ${cell.dateKey}`
              }
              aria-current={isSelected ? 'date' : undefined}
              className={cn(
                'relative flex h-12 w-full flex-col items-center justify-center gap-0.5 rounded-[3px] border-2 text-xs font-bold transition-colors sm:h-14',
                !cell.isCurrentMonth &&
                  'border-transparent text-[var(--kala-text-muted)] opacity-50 hover:border-[var(--kala-border)] hover:bg-[var(--kala-surface)] hover:opacity-100',
                cell.isCurrentMonth &&
                  !isSelected &&
                  !isToday &&
                  'border-[var(--kala-border-subtle)] text-[var(--kala-text)] hover:border-[var(--kala-border)] hover:bg-[var(--kala-surface)]',
                isToday &&
                  !isSelected &&
                  'border-[var(--kala-border)] bg-[var(--kala-highlight)] text-[var(--kala-highlight-text)] shadow-[2px_2px_0_0_var(--kala-shadow-color)]',
                isSelected &&
                  'border-[var(--kala-border)] bg-[var(--kala-accent)] text-[var(--kala-accent-contrast)] shadow-[2px_2px_0_0_var(--kala-shadow-color)]',
              )}
            >
              <span>{cell.day}</span>

              <span className="flex h-4 items-center justify-center gap-1">
                {hasNote ? (
                  <span
                    title="Ada catatan"
                    className={cn(
                      'inline-flex',
                      isSelected ? 'text-[var(--kala-accent-contrast)]' : 'text-[var(--kala-accent)]',
                    )}
                  >
                    <PenLine className="h-3.5 w-3.5" aria-hidden="true" />
                  </span>
                ) : null}
                {moodMeta ? (
                  <span
                    style={{
                      color: isSelected ? 'var(--kala-accent-contrast)' : moodMeta.colorVar,
                    }}
                    title={`Mood: ${moodMeta.label}`}
                    className="inline-flex"
                  >
                    <moodMeta.Icon className="h-3.5 w-3.5" aria-hidden={true} />
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
