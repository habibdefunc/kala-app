import { forwardRef, useState, type InputHTMLAttributes } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { cn } from '@/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  hint?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, error, hint, id, type = 'text', className, disabled, ...props },
  ref,
) {
  const [showPassword, setShowPassword] = useState(false);
  const inputId = id || props.name;
  const isPassword = type === 'password';
  const resolvedType = isPassword ? (showPassword ? 'text' : 'password') : type;

  return (
    <div className="flex flex-col gap-1.5">
      {label ? (
        <label htmlFor={inputId} className="text-sm font-medium text-[var(--kala-text)]">
          {label}
        </label>
      ) : null}
      <div className="relative flex items-center">
        <input
          ref={ref}
          id={inputId}
          type={resolvedType}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          className={cn(
            'min-h-[44px] w-full rounded-lg border bg-[var(--kala-elevated)] px-3.5 text-sm text-[var(--kala-text)] placeholder:text-[var(--kala-text-muted)] transition-colors',
            isPassword && 'pr-12',
            error
              ? 'border-[var(--kala-danger)]'
              : 'border-[var(--kala-border)] hover:border-[var(--kala-border-strong)] focus:border-[var(--kala-accent)]',
            className,
          )}
          {...props}
        />
        {isPassword ? (
          <button
            type="button"
            disabled={disabled}
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? 'Sembunyikan password' : 'Tampilkan password'}
            aria-pressed={showPassword}
            className="absolute right-0.5 inline-flex h-10 w-10 items-center justify-center rounded-lg text-[var(--kala-text-muted)] transition-colors hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)] disabled:opacity-50"
          >
            {showPassword ? (
              <EyeOff className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Eye className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        ) : null}
      </div>
      {error ? (
        <p className="text-xs text-[var(--kala-danger)]" role="alert">
          {error}
        </p>
      ) : hint ? (
        <p className="text-xs text-[var(--kala-text-muted)]">{hint}</p>
      ) : null}
    </div>
  );
});
