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
    <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Pilih mood hari ini">
      <span className="mr-1 text-xs font-medium text-[var(--kala-text-muted)]">Mood:</span>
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
              'inline-flex min-h-[44px] items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors',
              isSelected
                ? 'border-[var(--kala-accent)] bg-[var(--kala-accent-soft)] text-[var(--kala-text)]'
                : 'border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text-muted)] hover:border-[var(--kala-border-strong)] hover:text-[var(--kala-text)]',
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
  );
}
