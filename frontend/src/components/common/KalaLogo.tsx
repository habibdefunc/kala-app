import { cn } from '@/lib/cn';

interface KalaLogoProps {
  size?: 'sm' | 'md';
  showWordmark?: boolean;
  className?: string;
}

export function KalaLogo({ size = 'md', showWordmark = true, className }: KalaLogoProps) {
  const iconSize = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';

  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <svg
        viewBox="0 0 32 32"
        fill="none"
        aria-hidden="true"
        className={cn(iconSize, 'shrink-0')}
      >
        <rect x="4" y="4" width="26" height="26" rx="3" fill="var(--kala-shadow-color)" />
        <rect
          x="1.5"
          y="1.5"
          width="26"
          height="26"
          rx="3"
          fill="var(--kala-highlight)"
          stroke="var(--kala-border)"
          strokeWidth="2.5"
        />
        <path
          d="M8.5 7.5H12.5V13.2L17.8 7.5H22.4L16.3 14.1L22.7 21.5H17.9L13.6 16.3L12.5 17.5V21.5H8.5V7.5Z"
          fill="var(--kala-highlight-text)"
        />
      </svg>
      {showWordmark ? (
        <span className="text-lg font-extrabold tracking-tight text-[var(--kala-text)]">Kala</span>
      ) : null}
    </span>
  );
}
