import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Halaman Tidak Ditemukan');
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[var(--kala-bg)] px-6 text-center text-[var(--kala-text)]">
      <div className="kala-card flex max-w-md flex-col items-center gap-3 rounded-[4px] p-8">
        <p className="font-kala-mono rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-highlight)] px-2.5 py-0.5 text-xs font-semibold text-[var(--kala-highlight-text)]">
          ERROR 404
        </p>
        <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
          Halaman tidak ditemukan
        </h1>
        <p className="max-w-sm text-sm text-[var(--kala-text-muted)]">
          Tautan yang kamu buka tidak tersedia di Kala. Kembali ke halaman catatan hari ini.
        </p>
        <Link
          to={ROUTES.HOME}
          className="kala-press mt-2 inline-flex min-h-[44px] items-center justify-center rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-accent)] px-5 text-sm font-bold text-[var(--kala-accent-contrast)] hover:bg-[var(--kala-accent-hover)]"
        >
          Kembali ke Beranda
        </Link>
      </div>
    </main>
  );
}
