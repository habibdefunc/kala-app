import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { MoodSelector } from '@/features/components/MoodSelector';
import { AppShell } from '@/components/layout/AppShell';
import { GuestRoute, ProtectedRoute } from '@/components/common/RouteGuards';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { useAuthStore } from '@/stores/auth-store';
import { buildCalendarCells, isValidDateString, shiftDateKey } from '@/utils/date';

function renderWithProviders(ui: React.ReactElement, initialEntries: string[] = ['/']) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>
    </QueryClientProvider>,
  );
}

describe('LoginPage', () => {
  it('toggles password visibility and validates empty submission', async () => {
    renderWithProviders(<LoginPage />);

    expect(screen.getByRole('heading', { name: /masuk ke kala/i })).toBeInTheDocument();

    const passwordInput = screen.getByLabelText(/^password$/i);
    expect(passwordInput).toHaveAttribute('type', 'password');
    fireEvent.click(screen.getByRole('button', { name: /tampilkan password/i }));
    expect(passwordInput).toHaveAttribute('type', 'text');
    fireEvent.click(screen.getByRole('button', { name: /sembunyikan password/i }));
    expect(passwordInput).toHaveAttribute('type', 'password');

    fireEvent.click(screen.getByRole('button', { name: /^masuk$/i }));
    expect(await screen.findByText(/masukkan alamat email yang valid/i)).toBeInTheDocument();
  });
});

describe('RegisterPage', () => {
  it('validates minimum name, email, and password length', async () => {
    renderWithProviders(<RegisterPage />);

    fireEvent.change(screen.getByLabelText(/^nama$/i), { target: { value: 'A' } });
    fireEvent.change(screen.getByLabelText(/^email$/i), { target: { value: 'bukan-email' } });
    fireEvent.change(screen.getByLabelText(/^password$/i), { target: { value: '12345' } });
    fireEvent.click(screen.getByRole('button', { name: /daftar sekarang/i }));

    expect(await screen.findByText(/nama minimal 2 karakter/i)).toBeInTheDocument();
    expect(await screen.findByText(/masukkan alamat email yang valid/i)).toBeInTheDocument();
    expect(await screen.findByText(/password minimal 8 karakter/i)).toBeInTheDocument();
  });
});

describe('RouteGuards', () => {
  afterEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('redirects unauthenticated users from ProtectedRoute to /login', () => {
    useAuthStore.getState().clearSession();

    renderWithProviders(
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <div>Private Content</div>
            </ProtectedRoute>
          }
        />
        <Route path="/login" element={<div>Login Screen</div>} />
      </Routes>,
      ['/'],
    );

    expect(screen.getByText('Login Screen')).toBeInTheDocument();
  });

  it('redirects authenticated users from GuestRoute to /', () => {
    useAuthStore.getState().setSession({
      accessToken: 'fake-token',
      refreshToken: 'fake-refresh',
      user: {
        id: '1',
        name: 'Habib',
        email: 'habib@example.com',
        bio: null,
        theme_preference: 'light',
        timezone: 'Asia/Jakarta',
        in_app_notifications_enabled: true,
        created_at: '2026-12-28T00:00:00Z',
      },
    });

    renderWithProviders(
      <Routes>
        <Route
          path="/login"
          element={
            <GuestRoute>
              <div>Login Screen</div>
            </GuestRoute>
          }
        />
        <Route path="/" element={<div>Home Journal</div>} />
      </Routes>,
      ['/login'],
    );

    expect(screen.getByText('Home Journal')).toBeInTheDocument();
  });
});

describe('MoodSelector', () => {
  it('selects and unselects a mood option on click', () => {
    const onChange = vi.fn();
    const { rerender } = render(<MoodSelector value={null} onChange={onChange} />);

    fireEvent.click(screen.getByRole('button', { name: /senang/i }));
    expect(onChange).toHaveBeenCalledWith('happy');

    rerender(<MoodSelector value="happy" onChange={onChange} />);
    fireEvent.click(screen.getByRole('button', { name: /senang/i }));
    expect(onChange).toHaveBeenLastCalledWith(null);
  });
});

describe('AppShell bottom navigation and accessibility', () => {
  it('renders skip link, dynamic title, and all 5 bottom navbar links', () => {
    renderWithProviders(
      <AppShell title="Kalender">
        <div>Konten halaman</div>
      </AppShell>,
    );

    expect(document.title).toBe('Kalender - Kala');
    expect(screen.getByRole('link', { name: /langsung ke konten utama/i })).toHaveAttribute(
      'href',
      '#main-content',
    );
    expect(screen.getByRole('link', { name: /catatan/i })).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: /kalender/i })).toHaveAttribute('href', '/calendar');
    expect(screen.getByRole('link', { name: /cari/i })).toHaveAttribute('href', '/search');
    expect(screen.getByRole('link', { name: /notif/i })).toHaveAttribute('href', '/notifications');
    expect(screen.getByRole('link', { name: /profil/i })).toHaveAttribute('href', '/profile');

    fireEvent.click(screen.getByRole('button', { name: /keluar dari akun/i }));
    expect(screen.getByRole('dialog', { name: /keluar dari kala/i })).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^batal$/i }));
    expect(screen.queryByRole('dialog', { name: /keluar dari kala/i })).not.toBeInTheDocument();
  });
});

describe('ErrorBoundary', () => {
  it('renders fallback UI when a child throws an error', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    function BrokenChild(): React.ReactNode {
      throw new Error('Simulasi error');
    }

    render(
      <ErrorBoundary>
        <BrokenChild />
      </ErrorBoundary>,
    );

    expect(
      screen.getByRole('heading', { name: /terjadi kendala saat menampilkan halaman/i }),
    ).toBeInTheDocument();
    expect(screen.getByText('Simulasi error')).toBeInTheDocument();
    spy.mockRestore();
  });
});

describe('date utils', () => {
  it('validates YYYY-MM-DD strings and shifts dates accurately', () => {
    expect(isValidDateString('2026-12-28')).toBe(true);
    expect(isValidDateString('2026-02-30')).toBe(false);
    expect(shiftDateKey('2026-12-28', 4)).toBe('2027-01-01');
  });

  it('builds calendar grid with full 7-day rows', () => {
    const cells = buildCalendarCells('2026-12');
    expect(cells.length % 7).toBe(0);
    expect(cells.some((c) => c.dateKey === '2026-12-28' && c.isCurrentMonth)).toBe(true);
  });
});
