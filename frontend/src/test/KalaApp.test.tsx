import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { SearchPage } from '@/pages/SearchPage';
import { MoodSelector } from '@/features/components/MoodSelector';
import { MiniCalendar } from '@/features/components/MiniCalendar';
import { AppShell } from '@/components/layout/AppShell';
import { GuestRoute, ProtectedRoute } from '@/components/common/RouteGuards';
import { ErrorBoundary } from '@/components/common/ErrorBoundary';
import { noteApi } from '@/features/api/note.api';
import { useAuthStore } from '@/stores/auth-store';
import { buildCalendarCells, isValidDateString, shiftDateKey } from '@/utils/date';
import {
  evaluateNoteMath,
  extractAmountsExpression,
  formatIndonesianNumber,
  parseInlineFormatting,
} from '@/utils/note-format';
import { getStreakTierStyle } from '@/config/streak';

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

    const rememberCheckbox = screen.getByRole('checkbox', { name: /ingat saya/i });
    expect(rememberCheckbox).not.toBeChecked();
    fireEvent.click(rememberCheckbox);
    expect(rememberCheckbox).toBeChecked();
    fireEvent.click(rememberCheckbox);
    expect(rememberCheckbox).not.toBeChecked();

    fireEvent.click(screen.getByRole('button', { name: /^masuk$/i }));
    expect(await screen.findByText(/masukkan alamat email yang valid/i)).toBeInTheDocument();
  });

  it('auto-fills remembered email and checks remember-me on mount', () => {
    window.localStorage.setItem('kala_remembered_email', 'habib@example.com');
    renderWithProviders(<LoginPage />);

    expect(screen.getByLabelText(/^email$/i)).toHaveValue('habib@example.com');
    expect(screen.getByRole('checkbox', { name: /ingat saya/i })).toBeChecked();

    window.localStorage.removeItem('kala_remembered_email');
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

describe('MiniCalendar', () => {
  it('renders mood icon indicator on calendar date with mood', () => {
    render(
      <MiniCalendar
        monthKey="2026-12"
        selectedDate="2026-12-28"
        days={[{ note_date: '2026-12-28', has_content: true, mood: 'happy', is_pinned: false }]}
        onMonthChange={vi.fn()}
        onSelectDate={vi.fn()}
      />,
    );

    expect(
      screen.getByRole('button', { name: /buka catatan 2026-12-28, mood senang/i }),
    ).toBeInTheDocument();
  });
});

describe('AppShell bottom navigation and accessibility', () => {
  it('renders skip link, dynamic title, and all 4 bottom navbar links', () => {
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

describe('SearchPage split entries, checklist, and pagination', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('splits same-day entries separated by --- into separate cards and renders checkboxes', async () => {
    vi.spyOn(noteApi, 'searchNotes').mockResolvedValue({
      data: [
        {
          id: 'note-empty',
          note_date: '2026-12-28',
          snippet: '   ',
          mood: null,
          is_pinned: false,
          tags: [],
          updated_at: '2026-12-28T07:00:00Z',
        },
        {
          id: 'note-1',
          note_date: '2026-12-29',
          snippet: '[ ] sadksdjaksdjask --- kotes',
          mood: 'neutral',
          is_pinned: false,
          tags: [],
          updated_at: '2026-12-29T07:00:00Z',
        },
      ],
      paging: { page: 1, size: 50, total_item: 2, total_page: 1 },
    });
    vi.spyOn(noteApi, 'getTags').mockResolvedValue([]);
    vi.spyOn(noteApi, 'getStreak').mockResolvedValue({
      current_streak: 1,
      longest_streak: 1,
      last_active_date: '2026-12-29',
      is_active_today: true,
    });

    renderWithProviders(<SearchPage />, ['/search']);

    expect(await screen.findByText('sadksdjaksdjask')).toBeInTheDocument();
    expect(screen.getByText('kotes')).toBeInTheDocument();
    expect(screen.queryByText(/---/)).not.toBeInTheDocument();
    expect(screen.queryByText(/catatan kosong/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/28 desember 2026/i)).not.toBeInTheDocument();

    const checkbox = screen.getByRole('checkbox');
    expect(checkbox).not.toBeChecked();
  });

  it('paginates search results to max 5 cards per page', async () => {
    vi.spyOn(noteApi, 'searchNotes').mockResolvedValue({
      data: [
        {
          id: 'note-2',
          note_date: '2026-12-29',
          snippet: 'satu --- dua --- tiga --- empat --- lima --- enam',
          mood: null,
          is_pinned: false,
          tags: [],
          updated_at: '2026-12-29T07:00:00Z',
        },
      ],
      paging: { page: 1, size: 50, total_item: 1, total_page: 1 },
    });
    vi.spyOn(noteApi, 'getTags').mockResolvedValue([]);
    vi.spyOn(noteApi, 'getStreak').mockResolvedValue({
      current_streak: 1,
      longest_streak: 1,
      last_active_date: '2026-12-29',
      is_active_today: true,
    });

    renderWithProviders(<SearchPage />, ['/search']);

    expect(await screen.findByText('satu')).toBeInTheDocument();
    expect(screen.getByText('lima')).toBeInTheDocument();
    expect(screen.queryByText('enam')).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /halaman 2/i }));
    expect(screen.getByText('enam')).toBeInTheDocument();
    expect(screen.queryByText('satu')).not.toBeInTheDocument();
  });
});

describe('note-format inline formatting and math calculator', () => {
  it('parses bold and italic inline tokens safely', () => {
    const tokens = parseInlineFormatting('Makan **mi goreng** dan *jus jeruk*');
    expect(tokens).toEqual([
      { kind: 'text', value: 'Makan ' },
      { kind: 'bold', value: 'mi goreng' },
      { kind: 'text', value: ' dan ' },
      { kind: 'italic', value: 'jus jeruk' },
    ]);
  });

  it('evaluates +, -, *, /, %, and Indonesian suffixes (k, rb, jt)', () => {
    expect(evaluateNoteMath('5k + 10k')).toBe(15000);
    expect(evaluateNoteMath('50rb - 10%')).toBe(45000);
    expect(evaluateNoteMath('100k + 11%')).toBe(111000);
    expect(evaluateNoteMath('3 × 12.5k')).toBe(37500);
    expect(evaluateNoteMath('150k ÷ 3')).toBe(50000);
    expect(evaluateNoteMath('20% * 50k')).toBe(10000);
    expect(evaluateNoteMath('1.5jt / 2')).toBe(750000);
    expect(evaluateNoteMath('10 / 0')).toBeNull();
    expect(formatIndonesianNumber(15000)).toBe('15.000');
  });

  it('extracts Indonesian amounts from note draft for quick total', () => {
    expect(extractAmountsExpression('tadi makan mi 5k, minum jus 10k totalnya')).toBe('5k + 10k');
    expect(extractAmountsExpression('makan 15.000, parkir 2000')).toBe('15.000 + 2000');
  });

  it('evaluates mixed Indonesian text combined with numbers and operators', () => {
    expect(evaluateNoteMath('tadi makan mi 5k, minum jus 10k')).toBe(15000);
    expect(evaluateNoteMath('makan mi 5k + minum jus 10k')).toBe(15000);
    expect(evaluateNoteMath('baju 50rb diskon 10%')).toBe(45000);
    expect(evaluateNoteMath('patungan 150rb bagi 3 orang')).toBe(50000);
    expect(evaluateNoteMath('beli 3 kali kopi 12k')).toBe(36000);
    expect(evaluateNoteMath('makan Rp 15.000, es teh Rp 5.000')).toBe(20000);
  });
});

describe('streak color tiers', () => {
  it('maps streak counts to the 4 configured color tiers', () => {
    expect(getStreakTierStyle(0).tier).toBe('none');
    expect(getStreakTierStyle(1).tier).toBe('bright-red');
    expect(getStreakTierStyle(10).tier).toBe('bright-red');
    expect(getStreakTierStyle(11).tier).toBe('dark-red');
    expect(getStreakTierStyle(50).tier).toBe('dark-red');
    expect(getStreakTierStyle(51).tier).toBe('blazing-red');
    expect(getStreakTierStyle(100).tier).toBe('blazing-red');
    expect(getStreakTierStyle(101).tier).toBe('purple');
  });
});
