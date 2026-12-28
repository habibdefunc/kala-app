import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { ROUTES } from '@/config/routes';
import {
  changePasswordSchema,
  updateProfileSchema,
  type ChangePasswordFormValues,
  type UpdateProfileFormValues,
} from '@/features/schemas/auth.schema';
import {
  useChangePassword,
  useLogout,
  useProfile,
  useUpdatePreferences,
  useUpdateProfile,
} from '@/features/hooks/useAuth';
import { formatJoinedMonth } from '@/utils/date';
import { AppShell } from '@/components/layout/AppShell';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { StateView } from '@/components/common/StateView';

const TIMEZONE_OPTIONS = [
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore' },
  { value: 'UTC', label: 'UTC' },
];

export function ProfilePage() {
  const navigate = useNavigate();

  const profileQuery = useProfile();
  const updateProfileMutation = useUpdateProfile();
  const updatePrefsMutation = useUpdatePreferences();
  const changePasswordMutation = useChangePassword();
  const logoutMutation = useLogout();

  const profileForm = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { name: '', bio: '' },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: { current_password: '', new_password: '', confirm_password: '' },
  });

  useEffect(() => {
    if (profileQuery.data) {
      profileForm.reset({
        name: profileQuery.data.name,
        bio: profileQuery.data.bio ?? '',
      });
    }
  }, [profileQuery.data, profileForm]);

  const handleSaveProfile = (values: UpdateProfileFormValues) => {
    updateProfileMutation.mutate({
      name: values.name,
      bio: values.bio?.trim() ? values.bio.trim() : null,
    });
  };

  const handleThemeChange = (nextTheme: 'light' | 'dark') => {
    updatePrefsMutation.mutate(
      { theme_preference: nextTheme },
      {
        onSuccess: () =>
          toast.success(`Tema diubah ke mode ${nextTheme === 'dark' ? 'gelap' : 'terang'}.`),
      },
    );
  };

  const handleTimezoneChange = (nextTimezone: string) => {
    updatePrefsMutation.mutate(
      { timezone: nextTimezone },
      { onSuccess: () => toast.success('Zona waktu diperbarui.') },
    );
  };

  const handleNotifToggle = (enabled: boolean) => {
    updatePrefsMutation.mutate(
      { in_app_notifications_enabled: enabled },
      {
        onSuccess: () =>
          toast.success(enabled ? 'Notifikasi in-app diaktifkan.' : 'Notifikasi in-app dimatikan.'),
      },
    );
  };

  const handlePasswordSubmit = (values: ChangePasswordFormValues) => {
    changePasswordMutation.mutate(
      {
        current_password: values.current_password,
        new_password: values.new_password,
      },
      {
        onSuccess: () => passwordForm.reset(),
      },
    );
  };

  const handleLogout = () => {
    logoutMutation.mutate(undefined, {
      onSettled: () => navigate(ROUTES.LOGIN, { replace: true }),
    });
  };

  const user = profileQuery.data;
  const initial = user?.name?.trim().charAt(0).toUpperCase() || 'K';

  return (
    <AppShell title="Profil">
      {profileQuery.isLoading ? (
        <StateView kind="loading" title="Memuat profil akun..." />
      ) : profileQuery.isError || !user ? (
        <StateView
          kind="error"
          title="Gagal memuat profil"
          description={profileQuery.error?.message || 'Pastikan server backend sedang aktif.'}
          actionLabel="Coba lagi"
          onAction={() => profileQuery.refetch()}
        />
      ) : (
        <div className="flex flex-col gap-7">
          <section className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex min-w-0 items-center gap-4">
              <div
                className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-[var(--kala-accent)] text-xl font-bold text-[var(--kala-accent-contrast)]"
                aria-hidden="true"
              >
                {initial}
              </div>
              <div className="min-w-0">
                <h1 className="truncate text-xl font-bold text-[var(--kala-text)]">{user.name}</h1>
                <p className="truncate text-sm text-[var(--kala-text-muted)]">{user.email}</p>
                <p className="mt-0.5 text-xs text-[var(--kala-text-muted)]">
                  Bergabung sejak {formatJoinedMonth(user.created_at)}
                </p>
              </div>
            </div>
            <Button variant="danger" size="sm" onClick={handleLogout} loading={logoutMutation.isPending}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Keluar</span>
            </Button>
          </section>

          <section aria-label="Ringkasan statistik catatan" className="grid grid-cols-3 gap-2.5 sm:gap-3">
            <div className="rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-3 sm:p-4">
              <p className="text-[11px] text-[var(--kala-text-muted)] sm:text-xs">Total Catatan</p>
              <p className="mt-1 text-base font-bold text-[var(--kala-text)] sm:text-2xl">
                {user.stats.total_notes}{' '}
                <span className="text-xs font-normal text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
            <div className="rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-3 sm:p-4">
              <p className="text-[11px] text-[var(--kala-text-muted)] sm:text-xs">Streak Aktif</p>
              <p className="mt-1 text-base font-bold text-[var(--kala-accent)] sm:text-2xl">
                {user.stats.current_streak}{' '}
                <span className="text-xs font-normal text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
            <div className="rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-3 sm:p-4">
              <p className="text-[11px] text-[var(--kala-text-muted)] sm:text-xs">Terpanjang</p>
              <p className="mt-1 text-base font-bold text-[var(--kala-text)] sm:text-2xl">
                {user.stats.longest_streak}{' '}
                <span className="text-xs font-normal text-[var(--kala-text-muted)]">hari</span>
              </p>
            </div>
          </section>

          <section className="border-t border-[var(--kala-border)] pt-6">
            <h2 className="text-base font-semibold text-[var(--kala-text)]">Informasi Profil</h2>
            <form
              onSubmit={profileForm.handleSubmit(handleSaveProfile)}
              className="mt-4 flex flex-col gap-4"
              noValidate
            >
              <Input
                label="Nama"
                placeholder="Nama tampilan"
                error={profileForm.formState.errors.name?.message}
                {...profileForm.register('name')}
              />
              <div className="flex flex-col gap-1.5">
                <label htmlFor="bio" className="text-sm font-medium text-[var(--kala-text)]">
                  Bio singkat (opsional)
                </label>
                <textarea
                  id="bio"
                  rows={2}
                  maxLength={160}
                  placeholder="Tulis pengingat singkat untuk dirimu sendiri"
                  className="w-full rounded-lg border border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3.5 py-2.5 text-sm text-[var(--kala-text)] placeholder:text-[var(--kala-text-muted)] hover:border-[var(--kala-border-strong)] focus:border-[var(--kala-accent)]"
                  {...profileForm.register('bio')}
                />
                {profileForm.formState.errors.bio?.message ? (
                  <p className="text-xs text-[var(--kala-danger)]" role="alert">
                    {profileForm.formState.errors.bio.message}
                  </p>
                ) : null}
              </div>
              <div className="flex justify-end">
                <Button type="submit" loading={updateProfileMutation.isPending}>
                  Simpan Profil
                </Button>
              </div>
            </form>
          </section>

          <section className="border-t border-[var(--kala-border)] pt-6">
            <h2 className="text-base font-semibold text-[var(--kala-text)]">Preferensi</h2>
            <div className="mt-4 flex flex-col gap-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-sm font-medium text-[var(--kala-text)]">Tema tampilan</p>
                  <p className="text-xs text-[var(--kala-text-muted)]">
                    Pilih warna terang atau gelap yang nyaman di matamu.
                  </p>
                </div>
                <div className="flex gap-2">
                  <Button
                    variant={user.theme_preference === 'light' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => handleThemeChange('light')}
                    disabled={updatePrefsMutation.isPending}
                  >
                    Terang
                  </Button>
                  <Button
                    variant={user.theme_preference === 'dark' ? 'primary' : 'secondary'}
                    size="sm"
                    onClick={() => handleThemeChange('dark')}
                    disabled={updatePrefsMutation.isPending}
                  >
                    Gelap
                  </Button>
                </div>
              </div>

              <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                <label htmlFor="timezone" className="text-sm font-medium text-[var(--kala-text)]">
                  Zona waktu
                </label>
                <select
                  id="timezone"
                  value={user.timezone}
                  onChange={(e) => handleTimezoneChange(e.target.value)}
                  disabled={updatePrefsMutation.isPending}
                  className="min-h-[44px] rounded-lg border border-[var(--kala-border)] bg-[var(--kala-elevated)] px-3 text-sm text-[var(--kala-text)]"
                >
                  {TIMEZONE_OPTIONS.map((tz) => (
                    <option key={tz.value} value={tz.value}>
                      {tz.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <label
                    htmlFor="in-app-notif-toggle"
                    className="text-sm font-medium text-[var(--kala-text)]"
                  >
                    Notifikasi in-app
                  </label>
                  <p className="text-xs text-[var(--kala-text-muted)]">
                    Terima pemberitahuan pencapaian streak dan pengingat lembut di dalam aplikasi.
                  </p>
                </div>
                <input
                  id="in-app-notif-toggle"
                  type="checkbox"
                  checked={user.in_app_notifications_enabled}
                  onChange={(e) => handleNotifToggle(e.target.checked)}
                  disabled={updatePrefsMutation.isPending}
                  className="h-5 w-5 accent-[var(--kala-accent)]"
                />
              </div>
            </div>
          </section>

          <section className="border-t border-[var(--kala-border)] pt-6">
            <h2 className="text-base font-semibold text-[var(--kala-text)]">Keamanan Akun</h2>
            <form
              onSubmit={passwordForm.handleSubmit(handlePasswordSubmit)}
              className="mt-4 flex flex-col gap-4"
              noValidate
            >
              <Input
                label="Password saat ini"
                type="password"
                autoComplete="current-password"
                error={passwordForm.formState.errors.current_password?.message}
                {...passwordForm.register('current_password')}
              />
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <Input
                  label="Password baru"
                  type="password"
                  autoComplete="new-password"
                  placeholder="Minimal 8 karakter"
                  error={passwordForm.formState.errors.new_password?.message}
                  {...passwordForm.register('new_password')}
                />
                <Input
                  label="Ulangi password baru"
                  type="password"
                  autoComplete="new-password"
                  error={passwordForm.formState.errors.confirm_password?.message}
                  {...passwordForm.register('confirm_password')}
                />
              </div>
              <div className="flex justify-end">
                <Button
                  type="submit"
                  variant="secondary"
                  loading={changePasswordMutation.isPending}
                >
                  Ganti Password
                </Button>
              </div>
            </form>
          </section>

          <section className="flex justify-end border-t border-[var(--kala-border)] pt-6">
            <Button variant="danger" onClick={handleLogout} loading={logoutMutation.isPending}>
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Keluar dari Akun</span>
            </Button>
          </section>
        </div>
      )}
    </AppShell>
  );
}
