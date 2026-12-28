import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  Bell,
  BookOpenText,
  CalendarDays,
  Flame,
  LogOut,
  Moon,
  Search,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { cn } from '@/lib/cn';
import { ROUTES } from '@/config/routes';
import { useThemeStore } from '@/stores/theme-store';
import { useAuthStore } from '@/stores/auth-store';
import { useLogout, useUpdatePreferences } from '@/features/hooks/useAuth';
import { useStreak } from '@/features/hooks/useNotes';
import { useUnreadCount } from '@/features/hooks/useNotifications';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';

interface AppShellProps {
  title?: string;
  children: ReactNode;
}

export function AppShell({ title, children }: AppShellProps) {
  useDocumentTitle(title);
  const location = useLocation();
  const navigate = useNavigate();
  const [confirmLogoutOpen, setConfirmLogoutOpen] = useState(false);

  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);
  const user = useAuthStore((s) => s.user);
  const updatePrefsMutation = useUpdatePreferences();
  const logoutMutation = useLogout();

  const streakQuery = useStreak();
  const unreadQuery = useUnreadCount(true);

  const currentStreak = streakQuery.data?.current_streak ?? 0;
  const unreadCount = unreadQuery.data?.unread_count ?? 0;

  useEffect(() => {
    if (!confirmLogoutOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setConfirmLogoutOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmLogoutOpen]);

  const handleToggleTheme = () => {
    const next = theme === 'dark' ? 'light' : 'dark';
    toggleTheme();
    if (user) {
      updatePrefsMutation.mutate({ theme_preference: next });
    }
  };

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
      to: ROUTES.NOTIFICATIONS,
      label: 'Notif',
      Icon: Bell,
      badge: unreadCount,
      isActive: location.pathname === ROUTES.NOTIFICATIONS,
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
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-lg focus:bg-[var(--kala-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-[var(--kala-accent-contrast)]"
      >
        Langsung ke konten utama
      </a>
      <header className="sticky top-0 z-30 border-b border-[var(--kala-border)] bg-[var(--kala-bg)]">
        <div className="mx-auto flex h-14 w-full max-w-3xl items-center justify-between gap-2 px-4">
          <div className="flex items-center gap-2">
            <Link
              to={ROUTES.HOME}
              className="inline-flex min-h-[44px] items-center text-lg font-bold tracking-tight text-[var(--kala-accent)]"
            >
              Kala
            </Link>
            {title ? (
              <span className="text-sm font-medium text-[var(--kala-text-muted)]">/ {title}</span>
            ) : null}
          </div>

          <div className="flex items-center gap-1">
            <Link
              to={ROUTES.CALENDAR}
              aria-label={`Streak aktif ${currentStreak} hari`}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg bg-[var(--kala-accent-soft)] px-2.5 text-xs font-semibold text-[var(--kala-accent)] transition-opacity hover:opacity-90"
            >
              <Flame className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{currentStreak} hari</span>
            </Link>

            <Button
              variant="ghost"
              size="icon"
              onClick={handleToggleTheme}
              aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
            >
              {theme === 'dark' ? (
                <Sun className="h-5 w-5" aria-hidden="true" />
              ) : (
                <Moon className="h-5 w-5" aria-hidden="true" />
              )}
            </Button>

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
        className="mx-auto w-full max-w-3xl flex-1 px-4 pt-5 pb-[calc(5.75rem+env(safe-area-inset-bottom))] sm:pt-7"
      >
        {children}
      </main>

      <nav
        aria-label="Navigasi utama Kala"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--kala-border)] bg-[var(--kala-elevated)] pb-[env(safe-area-inset-bottom)]"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-5 px-2 py-1.5">
          {navItems.map(({ to, label, Icon, badge, isActive }) => (
            <Link
              key={to}
              to={to}
              aria-current={isActive ? 'page' : undefined}
              className={cn(
                'relative flex min-h-[52px] flex-col items-center justify-center gap-1 rounded-lg px-1 text-[11px] font-medium transition-colors sm:text-xs',
                isActive
                  ? 'bg-[var(--kala-accent-soft)] font-semibold text-[var(--kala-accent)]'
                  : 'text-[var(--kala-text-muted)] hover:bg-[var(--kala-surface)] hover:text-[var(--kala-text)]',
              )}
            >
              <span className="relative inline-flex">
                <Icon className="h-5 w-5" aria-hidden="true" />
                {badge && badge > 0 ? (
                  <span className="absolute -top-1.5 -right-2.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--kala-accent)] px-1 text-[10px] font-bold text-[var(--kala-accent-contrast)]">
                    {badge > 9 ? '9+' : badge}
                  </span>
                ) : null}
              </span>
              <span>{label}</span>
            </Link>
          ))}
        </div>
      </nav>

      {confirmLogoutOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40"
            aria-hidden="true"
            onClick={() => setConfirmLogoutOpen(false)}
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-dialog-title"
            className="relative z-10 w-full max-w-sm rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-5"
          >
            <h2 id="logout-dialog-title" className="text-base font-bold text-[var(--kala-text)]">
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
