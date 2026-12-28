import { Button } from '@/components/ui/Button';
import { Spinner } from '@/components/ui/Spinner';

interface StateViewProps {
  kind: 'loading' | 'empty' | 'error';
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function StateView({ kind, title, description, actionLabel, onAction }: StateViewProps) {
  if (kind === 'loading') {
    return (
      <div className="flex flex-col items-center justify-center py-10 text-center">
        <Spinner label={title} />
        {description ? (
          <p className="mt-2 max-w-sm text-xs text-[var(--kala-text-muted)]">{description}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] px-5 py-8 text-center">
      <p
        className={
          kind === 'error'
            ? 'text-sm font-semibold text-[var(--kala-danger)]'
            : 'text-sm font-semibold text-[var(--kala-text)]'
        }
      >
        {title}
      </p>
      {description ? (
        <p className="mt-1.5 max-w-sm text-sm text-[var(--kala-text-muted)]">{description}</p>
      ) : null}
      {actionLabel && onAction ? (
        <Button variant="secondary" size="sm" onClick={onAction} className="mt-4">
          {actionLabel}
        </Button>
      ) : null}
    </div>
  );
}
