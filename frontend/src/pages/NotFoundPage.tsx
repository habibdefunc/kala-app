import { Link } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';

export function NotFoundPage() {
  useDocumentTitle('Halaman Tidak Ditemukan');
  return (
    <main className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-[var(--kala-bg)] px-6 text-center text-[var(--kala-text)]">
      <p className="text-sm font-semibold text-[var(--kala-accent)]">404</p>
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Halaman tidak ditemukan</h1>
      <p className="max-w-sm text-sm text-[var(--kala-text-muted)]">
        Tautan yang kamu buka tidak tersedia di Kala. Kembali ke halaman catatan hari ini.
      </p>
      <Link
        to={ROUTES.HOME}
        className="mt-2 inline-flex min-h-[44px] items-center justify-center rounded-lg bg-[var(--kala-accent)] px-5 text-sm font-medium text-[var(--kala-accent-contrast)] transition-colors hover:bg-[var(--kala-accent-hover)]"
      >
        Kembali ke Beranda
      </Link>
    </main>
  );
}
