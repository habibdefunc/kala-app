import type { RefObject } from 'react';
import { Button } from '@/components/ui/Button';
import { formatIndonesianNumber } from '@/utils/note-format';

interface QuickCalculatorBarProps {
  inputRef: RefObject<HTMLInputElement | null>;
  expression: string;
  result: number | null;
  draftAmountsExpression: string;
  onChangeExpression: (next: string) => void;
  onAppendOperator: (op: string) => void;
  onInsertToNote: () => void;
  onClose: () => void;
}

const OPERATORS = ['+', '-', '×', '÷', '%'] as const;

export function QuickCalculatorBar({
  inputRef,
  expression,
  result,
  draftAmountsExpression,
  onChangeExpression,
  onAppendOperator,
  onInsertToNote,
  onClose,
}: QuickCalculatorBarProps) {
  return (
    <div className="flex flex-col gap-2.5 border-b-2 border-[var(--kala-border)] bg-[var(--kala-bg)] px-3 py-3 sm:px-4">
      <div className="flex flex-wrap items-center gap-2">
        <label htmlFor="kala-calc-input" className="sr-only">
          Rumus hitung cepat
        </label>
        <input
          ref={inputRef}
          id="kala-calc-input"
          type="text"
          value={expression}
          onChange={(e) => onChangeExpression(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              onClose();
            } else if (e.key === 'Enter' && result !== null) {
              e.preventDefault();
              onInsertToNote();
            }
          }}
          placeholder="Misal: makan mi 5k, jus 10k atau 50k - 10%"
          className="font-kala-mono min-h-[44px] min-w-[180px] flex-1 rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3 text-xs font-semibold text-[var(--kala-text)] placeholder:text-[var(--kala-text-muted)] focus:border-[var(--kala-accent)] focus:outline-none"
        />
        {result !== null ? (
          <span className="font-kala-mono inline-flex min-h-[44px] items-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-highlight)] px-3 text-xs font-bold text-[var(--kala-highlight-text)]">
            = {formatIndonesianNumber(result)}
          </span>
        ) : null}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Operator matematika"
        >
          {OPERATORS.map((op) => (
            <button
              key={op}
              type="button"
              onClick={() => onAppendOperator(op)}
              aria-label={`Operator ${op}`}
              className="kala-press font-kala-mono inline-flex h-9 min-w-[36px] items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] px-2 text-xs font-bold text-[var(--kala-text)] hover:bg-[var(--kala-surface)]"
            >
              {op}
            </button>
          ))}
          {draftAmountsExpression ? (
            <button
              type="button"
              onClick={() => onChangeExpression(draftAmountsExpression)}
              className="font-kala-mono inline-flex h-9 items-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-surface)] px-2.5 text-[11px] font-semibold text-[var(--kala-accent)] hover:bg-[var(--kala-accent-soft)] hover:text-[var(--kala-accent-soft-text)]"
            >
              Ambil dari catatan
            </button>
          ) : null}
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={result === null}
          onClick={onInsertToNote}
          className="min-h-[38px] px-3 text-xs"
        >
          Tambahkan ke catatan
        </Button>
      </div>
    </div>
  );
}
