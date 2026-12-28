import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { loginSchema, type LoginFormValues } from '@/features/schemas/auth.schema';
import { useLogin } from '@/features/hooks/useAuth';
import { useThemeStore } from '@/stores/theme-store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function LoginPage() {
  useDocumentTitle('Masuk');
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  const onSubmit = (values: LoginFormValues) => {
    loginMutation.mutate(values, {
      onSuccess: () => navigate(ROUTES.HOME, { replace: true }),
    });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--kala-bg)] px-4 py-6 sm:px-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-between">
        <span className="text-lg font-bold tracking-tight text-[var(--kala-accent)]">Kala</span>
        <Button
          variant="ghost"
          size="icon"
          onClick={toggleTheme}
          aria-label={theme === 'dark' ? 'Ganti ke tema terang' : 'Ganti ke tema gelap'}
        >
          {theme === 'dark' ? (
            <Sun className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Moon className="h-5 w-5" aria-hidden="true" />
          )}
        </Button>
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="rounded-xl border border-[var(--kala-border)] bg-[var(--kala-elevated)] p-6 sm:p-8">
          <h1 className="text-2xl font-bold tracking-tight text-[var(--kala-text)]">
            Masuk ke Kala
          </h1>
          <p className="mt-1.5 text-sm text-[var(--kala-text-muted)]">
              Ruang tenang untuk mencatat harimu.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
            <Input
              label="Email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              error={errors.email?.message}
              {...register('email')}
            />
            <Input
              label="Password"
              type="password"
              autoComplete="current-password"
              placeholder="Masukkan password"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={loginMutation.isPending} className="mt-2 w-full">
              Masuk
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--kala-text-muted)]">
            Belum punya akun?{' '}
            <Link
              to={ROUTES.REGISTER}
              className="font-semibold text-[var(--kala-accent)] hover:underline"
            >
              Buat akun baru
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
