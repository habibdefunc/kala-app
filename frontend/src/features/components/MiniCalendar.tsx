import { ChevronLeft, ChevronRight } from 'lucide-react';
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
    <section aria-label="Kalender bulanan" className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => onMonthChange(shiftMonthKey(monthKey, -1))}
          aria-label="Bulan sebelumnya"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--kala-text-muted)] hover:bg-[var(--kala-elevated)] hover:text-[var(--kala-text)]"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>
        <p className="text-sm font-semibold text-[var(--kala-text)]">
          {formatMonthLabel(monthKey)}
        </p>
        <button
          type="button"
          onClick={() => onMonthChange(shiftMonthKey(monthKey, 1))}
          aria-label="Bulan berikutnya"
          className="inline-flex h-11 w-11 items-center justify-center rounded-lg text-[var(--kala-text-muted)] hover:bg-[var(--kala-elevated)] hover:text-[var(--kala-text)]"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      <div className="grid grid-cols-7 text-center text-[11px] font-medium text-[var(--kala-text-muted)]">
        {DAY_HEADERS.map((label) => (
          <span key={label} className="py-1">
            {label}
          </span>
        ))}
      </div>

      <div className={cn('grid grid-cols-7 gap-0.5', isLoading && 'opacity-70')}>
        {cells.map((cell) => {
          const info = dayMap.get(cell.dateKey);
          const isSelected = cell.dateKey === selectedDate;
          const isToday = cell.dateKey === today;
          const moodMeta = info ? getMoodMeta(info.mood) : null;
          const dotColor = moodMeta ? moodMeta.colorVar : 'var(--kala-accent)';

          return (
            <button
              key={cell.dateKey}
              type="button"
              onClick={() => onSelectDate(cell.dateKey)}
              aria-label={`Buka catatan ${cell.dateKey}`}
              aria-current={isSelected ? 'date' : undefined}
              className={cn(
                'relative flex h-10 w-full flex-col items-center justify-center rounded-lg text-xs font-medium transition-colors',
                !cell.isCurrentMonth && 'text-[var(--kala-text-muted)] opacity-45',
                cell.isCurrentMonth && !isSelected && 'text-[var(--kala-text)] hover:bg-[var(--kala-elevated)]',
                isToday && !isSelected && 'border border-[var(--kala-accent)] font-semibold',
                isSelected &&
                  'bg-[var(--kala-accent)] font-semibold text-[var(--kala-accent-contrast)]',
              )}
            >
              <span>{cell.day}</span>
              {info?.has_content ? (
                <span
                  className="mt-0.5 h-1.5 w-1.5 rounded-full"
                  style={{
                    backgroundColor: isSelected ? 'var(--kala-accent-contrast)' : dotColor,
                  }}
                  aria-hidden="true"
                />
              ) : (
                <span className="mt-0.5 h-1.5 w-1.5" aria-hidden="true" />
              )}
            </button>
          );
        })}
      </div>
    </section>
  );
}
