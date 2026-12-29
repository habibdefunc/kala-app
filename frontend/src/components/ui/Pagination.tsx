import { ChevronLeft, ChevronRight } from 'lucide-react';
import { cn } from '@/lib/cn';

interface PaginationProps {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

function getVisiblePages(currentPage: number, totalPages: number): number[] {
  const maxVisible = 5;
  if (totalPages <= maxVisible) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  const half = Math.floor(maxVisible / 2);
  let start = Math.max(1, currentPage - half);
  const end = Math.min(totalPages, start + maxVisible - 1);
  start = Math.max(1, end - maxVisible + 1);
  return Array.from({ length: end - start + 1 }, (_, idx) => start + idx);
}

export function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const startItem = (currentPage - 1) * pageSize + 1;
  const endItem = Math.min(currentPage * pageSize, totalItems);
  const pages = getVisiblePages(currentPage, totalPages);

  return (
    <nav
      aria-label="Navigasi halaman"
      className={cn(
        'flex flex-wrap items-center justify-between gap-3 border-t-2 border-[var(--kala-border)] pt-3',
        className,
      )}
    >
      <p className="font-kala-mono text-xs font-semibold text-[var(--kala-text-muted)]">
        {startItem}-{endItem} dari {totalItems}
      </p>

      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          aria-label="Halaman sebelumnya"
          className="kala-press inline-flex h-11 w-11 items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text)] hover:bg-[var(--kala-surface)] disabled:opacity-40 disabled:shadow-none"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
        </button>

        {pages.map((page) => {
          const isActive = page === currentPage;
          return (
            <button
              key={page}
              type="button"
              onClick={() => onPageChange(page)}
              aria-label={`Halaman ${page}`}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'kala-press font-kala-mono inline-flex h-11 min-w-[44px] items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] px-2.5 text-xs font-bold',
                isActive
                  ? 'bg-[var(--kala-accent)] text-[var(--kala-accent-contrast)]'
                  : 'bg-[var(--kala-elevated)] text-[var(--kala-text)] hover:bg-[var(--kala-surface)]',
              )}
            >
              {page}
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          aria-label="Halaman berikutnya"
          className="kala-press inline-flex h-11 w-11 items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] text-[var(--kala-text)] hover:bg-[var(--kala-surface)] disabled:opacity-40 disabled:shadow-none"
        >
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}
