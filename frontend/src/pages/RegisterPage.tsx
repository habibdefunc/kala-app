import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { Moon, Sun } from 'lucide-react';
import { ROUTES } from '@/config/routes';
import { registerSchema, type RegisterFormValues } from '@/features/schemas/auth.schema';
import { useRegister } from '@/features/hooks/useAuth';
import { useThemeStore } from '@/stores/theme-store';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';

export function RegisterPage() {
  useDocumentTitle('Daftar');
  const navigate = useNavigate();
  const registerMutation = useRegister();
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggleTheme);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { name: '', email: '', password: '' },
  });

  const onSubmit = (values: RegisterFormValues) => {
    registerMutation.mutate(values, {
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
            Buat akun Kala
          </h1>
          <p className="mt-1.5 text-sm text-[var(--kala-text-muted)]">
            Buat ruang tenang untuk mencatat harimu.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="mt-6 flex flex-col gap-4" noValidate>
            <Input
              label="Nama"
              type="text"
              autoComplete="name"
              placeholder="Nama panggilanmu"
              error={errors.name?.message}
              {...register('name')}
            />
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
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              error={errors.password?.message}
              {...register('password')}
            />

            <Button type="submit" loading={registerMutation.isPending} className="mt-2 w-full">
              Daftar Sekarang
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-[var(--kala-text-muted)]">
            Sudah punya akun?{' '}
            <Link
              to={ROUTES.LOGIN}
              className="font-semibold text-[var(--kala-accent)] hover:underline"
            >
              Masuk di sini
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}
