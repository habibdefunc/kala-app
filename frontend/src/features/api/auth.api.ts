import { apiClient } from '@/lib/api-client';
import type { ApiResponse } from '@/types/api';
import type {
  AuthResponse,
  TokenResponse,
  User,
  UserProfile,
} from '@/features/types/auth.types';
import type {
  LoginFormValues,
  RegisterFormValues,
  UpdatePreferencesFormValues,
} from '@/features/schemas/auth.schema';

export const authApi = {
  async register(payload: RegisterFormValues): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/api/auth/register', payload);
    return res.data.data;
  },

  async login(payload: LoginFormValues): Promise<AuthResponse> {
    const res = await apiClient.post<ApiResponse<AuthResponse>>('/api/auth/login', payload);
    return res.data.data;
  },

  async refresh(refreshToken: string): Promise<TokenResponse> {
    const res = await apiClient.post<ApiResponse<TokenResponse>>('/api/auth/refresh', {
      refresh_token: refreshToken,
    });
    return res.data.data;
  },

  async logout(refreshToken: string): Promise<boolean> {
    const res = await apiClient.post<ApiResponse<boolean>>('/api/auth/logout', {
      refresh_token: refreshToken,
    });
    return res.data.data;
  },

  async getMe(signal?: AbortSignal): Promise<UserProfile> {
    const res = await apiClient.get<ApiResponse<UserProfile>>('/api/me', { signal });
    return res.data.data;
  },

  async updateProfile(payload: { name: string; bio: string | null }): Promise<User> {
    const res = await apiClient.patch<ApiResponse<User>>('/api/me', payload);
    return res.data.data;
  },

  async updatePreferences(payload: UpdatePreferencesFormValues): Promise<User> {
    const res = await apiClient.patch<ApiResponse<User>>('/api/me/preferences', payload);
    return res.data.data;
  },

  async changePassword(payload: {
    current_password: string;
    new_password: string;
  }): Promise<boolean> {
    const res = await apiClient.put<ApiResponse<boolean>>('/api/me/password', payload);
    return res.data.data;
  },
};
