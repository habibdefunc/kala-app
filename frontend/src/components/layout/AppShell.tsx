import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpenText,
  CalendarDays,
  Flame,
  LogOut,
  Search,
  User as UserIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/config/routes';
import { getStreakTierStyle } from '@/config/streak';
import { useLogout } from '@/features/hooks/useAuth';
import { useStreak } from '@/features/hooks/useNotes';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';
import { KalaLogo } from '@/components/common/KalaLogo';

interface AppShellProps {
  title?: string;
  children: ReactNode;
}

export function AppShell({ title, children }: AppShellProps) {
  useDocumentTitle(title);
  const location = useLocation();
  const navigate = useNavigate();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);
  const logoutMutation = useLogout();

  const streakQuery = useStreak();

  const currentStreak = streakQuery.data?.current_streak ?? 0;
  const streakAppearance = getStreakTierStyle(currentStreak);

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmLogoutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLogoutOpen]);

  const handleConfirmLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => {
        setConfirmLogoutOpen(false);
        navigate(ROUTES.LOGIN, { replace: true });
      },
    });
  };

  const navItems = [
    {
      to: ROUTES.HOME,
      label: 'Catatan',
      Icon: BookOpenText,
      isActive: location.pathname === ROUTES.HOME || location.pathname.startsWith('/date/'),
    },
    {
      to: ROUTES.CALENDAR,
      label: 'Kalender',
      Icon: CalendarDays,
      isActive: location.pathname === ROUTES.CALENDAR,
    },
    {
      to: ROUTES.SEARCH,
      label: 'Cari',
      Icon: Search,
      isActive: location.pathname === ROUTES.SEARCH,
    },
    {
      to: ROUTES.PROFILE,
      label: 'Profil',
      Icon: UserIcon,
      isActive: location.pathname === ROUTES.PROFILE,
    },
  ];

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--kala-bg)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[3px] focus:border-2 focus:border-[var(--kala-border)] focus:bg-[var(--kala-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[var(--kala-accent-contrast)]"
      >
        Langsung ke konten utama
      </a>
      <header className="sticky top-0 z-30 border-b-2 border-[var(--kala-border)] bg-[var(--kala-bg)]">
        <div className="mx-auto flex h-16 w-full max-w-3xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2.5">
            <Link to={ROUTES.HOME} className="inline-flex min-h-[44px] items-center">
              <KalaLogo size="sm" />
            </Link>
            {title ? (
              <span className="font-kala-mono text-xs font-semibold uppercase tracking-wide text-[var(--kala-text-muted)]">
                / {title}
              </span>
            ) : null}
          </div>

          <div className="flex items-center gap-1.5">
            <Link
              to={ROUTES.CALENDAR}
              aria-label={`Streak aktif ${currentStreak} hari`}
              className="kala-press font-kala-mono inline-flex min-h-[38px] items-center gap-1.5 rounded-[3px] border-2 border-[var(--kala-border)] bg-[var(--kala-highlight)] px-2.5 text-xs font-bold text-[var(--kala-highlight-text)]"
            >
              <Flame
                className="h-4 w-4"
                style={{ color: streakAppearance.color }}
                fill={streakAppearance.fill}
                aria-hidden="true"
              />
              <span>{currentStreak} hari</span>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={() => setConfirmLogoutOpen(true)}
              aria-label="Keluar dari akun"
              className="hover:text-[var(--kala-danger)]"
            >
              <LogOut className="h-5 w-5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </header>

      <main
        id="main-content"
        className="mx-auto w-full max-w-3xl flex-1 px-4 pt-6 pb-[calc(6rem+env(safe-area-inset-bottom))] sm:pt-8"
      >
        {children}
      </main>

      <nav
        aria-label="Navigasi utama Kala"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--kala-border)] bg-[var(--kala-elevated)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-4 gap-1 px-2 py-2">
          {navItems.map(({ to, label, Icon, isActive }) => (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-[3px] border-2 px-1 text-[11px] font-semibold transition-colors sm:text-xs',
                isActive
                  ? 'border-[var(--kala-border)] bg-[var(--kala-accent-soft)] font-bold text-[var(--kala-accent-soft-text)] shadow-[2px_2px_0_0_var(--kala-shadow-color)]'
                  : 'border-transparent text-[var(--kala-text-muted)] hover:border-[var(--kala-border)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)]',
              )}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {confirmLogoutOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/50"
            aria-hidden="true"
            onClick={() => setConfirmLogoutOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="kala-card relative z-10 w-full max-w-sm rounded-[4px] p-5"
          >
            <h2 id="logout-dialog-title" className="text-base font-extrabold text-[var(--kala-text)]">
              Keluar dari Kala?
            </h2>
            <p className="mt-1.5 text-sm text-[var(--kala-text-muted)]">
              Sesi login di perangkat ini akan diakhiri. Kamu bisa masuk kembali kapan saja.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setConfirmLogoutOpen(false)}
                disabled={logoutMutation.isPending}
              >
                Batal
              </Button>
              <Button
                variant="danger"
                size="sm"
                onClick={handleConfirmLogout}
                loading={logoutMutation.isPending}
              >
                Keluar
              </Button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
