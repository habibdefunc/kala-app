import { cn } from '@/lib/cn';

interface SpinnerProps {
  label?: string;
  className?: string;
}

export function Spinner({ label = 'Memuat data...', className }: SpinnerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn('inline-flex items-center gap-2.5 text-sm text-[var(--kala-text-muted)]', className)}
    >
      <span
        className="h-4 w-4 animate-spin rounded-full border-2 border-[var(--kala-accent)] border-t-transparent"
        aria-hidden="true"
      />
      <span>{label}</span>
    </div>
  );
}
