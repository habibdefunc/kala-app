import { useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/config/routes';
import { loginSchema, type LoginFormValues } from '@/features/schemas/auth.schema';
import { useLogin } from '@/features/hooks/useAuth';
import { useDocumentTitle } from '@/hooks/useDocumentTitle';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { KalaLogo } from '@/components/common/KalaLogo';

const REMEMBERED_EMAIL_KEY = 'kala_remembered_email';

function getRememberedEmail(): string {
  try {
    return window.localStorage.getItem(REMEMBERED_EMAIL_KEY) ?? '';
  } catch {
    return '';
  }
}

interface PasswordCredentialShape extends Credential {
  password?: string;
}

interface PasswordCredentialCtor {
  new (data: { id: string; password: string; name?: string }): Credential;
}

async function storeBrowserCredential(email: string, password: string): Promise<void> {
  try {
    const win = window as Window & { PasswordCredential?: PasswordCredentialCtor };
    if (win.PasswordCredential && navigator.credentials?.store) {
      const cred = new win.PasswordCredential({ id: email, password });
      await navigator.credentials.store(cred);
    }
  } catch {
    // Ignore if browser blocks or doesn't support Credential Management API
  }
}

export function LoginPage() {
  useDocumentTitle('Masuk');
  const navigate = useNavigate();
  const loginMutation = useLogin();
  const rememberedEmail = getRememberedEmail();

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: rememberedEmail,
      password: '',
      remember_me: Boolean(rememberedEmail),
    },
  });

  useEffect(() => {
    if (!rememberedEmail || !navigator.credentials?.get) return;
    let active = true;

    void (async () => {
      try {
        const cred = (await navigator.credentials.get({
          password: true,
          mediation: 'silent',
        } as CredentialRequestOptions)) as PasswordCredentialShape | null;
        if (active && cred && cred.type === 'password') {
          if (cred.id) setValue('email', cred.id);
          if (cred.password) setValue('password', cred.password);
          setValue('remember_me', true);
        }
      } catch {
        // Ignore if browser does not support silent password credential retrieval
      }
    })();

    return () => {
      active = false;
    };
  }, [rememberedEmail, setValue]);

  const onSubmit = (values: LoginFormValues) => {
    const trimmedEmail = values.email.trim();
    try {
      if (values.remember_me) {
        window.localStorage.setItem(REMEMBERED_EMAIL_KEY, trimmedEmail);
      } else {
        window.localStorage.removeItem(REMEMBERED_EMAIL_KEY);
      }
    } catch {
      // Ignore storage quota / private mode errors
    }

    loginMutation.mutate(values, {
      onSuccess: () => {
        if (values.remember_me) {
          void storeBrowserCredential(trimmedEmail, values.password);
        }
        navigate(ROUTES.HOME, { replace: true });
      },
    });
  };

  return (
    <div className="flex min-h-dvh flex-col bg-[var(--kala-bg)] px-4 py-6 sm:px-6">
      <header className="mx-auto flex w-full max-w-md items-center justify-between border-b-2 border-[var(--kala-border)] pb-3">
        <KalaLogo />
      </header>

      <main className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <div className="kala-card rounded-[4px] p-6 sm:p-8">
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--kala-text)]">
            Masuk ke Kala
          </h1>
          <p className="mt-1.5 text-sm text-[var(--kala-text-muted)]">
            Ruang tenang untuk mencatat harimu.
          </p>

          <form
            method="post"
            onSubmit={handleSubmit(onSubmit)}
            autoComplete="on"
            className="mt-6 flex flex-col gap-4"
            noValidate
          >
            <Input
              label="Email"
              type="email"
              autoComplete="username"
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

            <div className="flex min-h-[44px] items-center gap-2.5">
              <input
                id="remember-me"
                type="checkbox"
                className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--kala-accent)]"
                {...register('remember_me')}
              />
              <label
                htmlFor="remember-me"
                className="cursor-pointer select-none text-sm font-medium text-[var(--kala-text)]"
              >
                Ingat saya
              </label>
            </div>

            <Button type="submit" loading={loginMutation.isPending} className="mt-1 w-full">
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
