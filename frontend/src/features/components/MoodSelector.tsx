import { cn } from '@/lib/cn';
import { MOOD_OPTIONS } from '@/config/mood';
import type { MoodType } from '@/features/types/note.types';

interface MoodSelectorProps {
  value: MoodType | null;
  onChange: (mood: MoodType | null) => void;
  disabled?: boolean;
}

export function MoodSelector({ value, onChange, disabled }: MoodSelectorProps) {
  return (
    <div className="flex items-start gap-2.5" role="group" aria-label="Pilih mood hari ini">
      <span className="font-kala-mono shrink-0 pt-3.5 text-xs font-semibold uppercase tracking-wide text-[var(--kala-text-muted)]">
        Mood
      </span>
      <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
        {MOOD_OPTIONS.map(({ value: moodVal, label, colorVar, Icon }) => {
          const isSelected = value === moodVal;
          return (
            <button
              key={moodVal}
              type="button"
              disabled={disabled}
              aria-pressed={isSelected}
              onClick={() => onChange(isSelected ? null : moodVal)}
              className={cn(
                'kala-press inline-flex min-h-[44px] items-center gap-1.5 rounded-[3px] border-2 px-3 text-xs font-bold',
                isSelected
                  ? 'border-[var(--kala-border)] bg-[var(--kala-accent-soft)] text-[var(--kala-accent-soft-text)]'
                  : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text-muted)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)]',
              )}
            >
              <span style={{ color: isSelected ? colorVar : undefined }} className="inline-flex">
                <Icon className="h-4 w-4" aria-hidden={true} />
              </span>
              <span>{label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
