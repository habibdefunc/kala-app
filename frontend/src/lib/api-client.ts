import axios, { type AxiosError } from 'axios';
import { env } from '@/lib/env';
import { useAuthStore } from '@/stores/auth-store';

export const apiClient = axios.create({
  baseURL: env.apiBaseUrl,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ errors?: string | Record<string, string[]> }>) => {
    const requestUrl = error.config?.url ?? '';
    const isAuthEndpoint =
      requestUrl.includes('/api/auth/login') || requestUrl.includes('/api/auth/register');

    if (error.response?.status === 401 && !isAuthEndpoint) {
      useAuthStore.getState().clearSession();
    }

    const rawErrors = error.response?.data?.errors;
    const message =
      typeof rawErrors === 'string'
        ? rawErrors
        : rawErrors
          ? Object.values(rawErrors).flat().join(', ')
          : error.message || 'Terjadi gangguan jaringan. Coba lagi sebentar.';

    return Promise.reject(new Error(message));
  },
);
