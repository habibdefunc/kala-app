import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { authApi } from '@/features/api/auth.api';
import { useAuthStore } from '@/stores/auth-store';
import { useThemeStore } from '@/stores/theme-store';
import type {
  LoginFormValues,
  RegisterFormValues,
  UpdatePreferencesFormValues,
} from '@/features/schemas/auth.schema';

export const AUTH_QUERY_KEYS = {
  me: ['auth', 'me'] as const,
};

export function useProfile() {
  const accessToken = useAuthStore((s) => s.accessToken);
  const setUser = useAuthStore((s) => s.setUser);
  const setTheme = useThemeStore((s) => s.setTheme);

  return useQuery({
    queryKey: AUTH_QUERY_KEYS.me,
    queryFn: async ({ signal }) => {
      const profile = await authApi.getMe(signal);
      setUser(profile);
      setTheme(profile.theme_preference);
      return profile;
    },
    enabled: Boolean(accessToken),
  });
}

export function useLogin() {
  const setSession = useAuthStore((s) => s.setSession);
  const setTheme = useThemeStore((s) => s.setTheme);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: LoginFormValues) => authApi.login(payload),
    onSuccess: (data) => {
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.user,
      });
      setTheme(data.user.theme_preference);
      queryClient.clear();
      toast.success(`Selamat datang kembali, ${data.user.name}.`);
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useRegister() {
  const setSession = useAuthStore((s) => s.setSession);
  const setTheme = useThemeStore((s) => s.setTheme);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: RegisterFormValues) => {
      const detectedTimezone =
        payload.timezone || Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Jakarta';
      return authApi.register({ ...payload, timezone: detectedTimezone });
    },
    onSuccess: (data) => {
      setSession({
        accessToken: data.access_token,
        refreshToken: data.refresh_token,
        user: data.user,
      });
      setTheme(data.user.theme_preference);
      queryClient.clear();
      toast.success('Akun berhasil dibuat. Selamat mencatat.');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useLogout() {
  const refreshToken = useAuthStore((s) => s.refreshToken);
  const clearSession = useAuthStore((s) => s.clearSession);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async () => {
      if (refreshToken) {
        try {
          await authApi.logout(refreshToken);
        } catch {
          // Always clear local session even if server token already expired
        }
      }
      return true;
    },
    onSettled: () => {
      clearSession();
      queryClient.clear();
      toast.success('Kamu telah keluar dari Kala.');
    },
  });
}

export function useUpdateProfile() {
  const setUser = useAuthStore((s) => s.setUser);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { name: string; bio: string | null }) => authApi.updateProfile(payload),
    onSuccess: (user) => {
      setUser(user);
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.me });
      toast.success('Profil berhasil disimpan.');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useUpdatePreferences() {
  const setUser = useAuthStore((s) => s.setUser);
  const setTheme = useThemeStore((s) => s.setTheme);
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: UpdatePreferencesFormValues) => authApi.updatePreferences(payload),
    onSuccess: (user) => {
      setUser(user);
      setTheme(user.theme_preference);
      queryClient.invalidateQueries({ queryKey: AUTH_QUERY_KEYS.me });
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}

export function useChangePassword() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: (payload: { current_password: string; new_password: string }) =>
      authApi.changePassword(payload),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['notifications'] });
      toast.success('Password berhasil diperbarui.');
    },
    onError: (err: Error) => {
      toast.error(err.message);
    },
  });
}
