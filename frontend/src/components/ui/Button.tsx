import type { ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
type ButtonSize = 'sm' | 'md' | 'icon';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'border-2 border-[var(--kala-border)] bg-[var(--kala-accent)] text-[var(--kala-accent-contrast)] hover:bg-[var(--kala-accent-hover)] kala-press',
  secondary:
    'border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text)] hover:bg-[var(--kala-surface)] kala-press',
  ghost:
    'border-2 border-transparent bg-transparent text-[var(--kala-text-muted)] hover:border-[var(--kala-border)] hover:bg-[var(--kala-elevated)] hover:text-[var(--kala-text)]',
  danger:
    'border-2 border-[var(--kala-border)] bg-[var(--kala-danger-soft)] text-[var(--kala-danger)] hover:brightness-95 kala-press',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'min-h-[44px] px-3.5 text-sm',
  md: 'min-h-[44px] px-4 text-sm',
  icon: 'h-11 w-11 p-0',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[3px] font-bold tracking-tight transition-colors duration-150 disabled:opacity-50 disabled:shadow-none',
        variantClasses[variant],
        sizeClasses[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <span
          className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </button>
  );
}
