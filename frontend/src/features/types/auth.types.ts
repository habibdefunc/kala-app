export type ThemePreference = 'light' | 'dark';

export interface User {
  id: string;
  name: string;
  email: string;
  bio: string | null;
  theme_preference: ThemePreference;
  timezone: string;
  in_app_notifications_enabled: boolean;
  created_at: string;
}

export interface UserStats {
  total_notes: number;
  current_streak: number;
  longest_streak: number;
}

export interface UserProfile extends User {
  stats: UserStats;
}

export interface TokenResponse {
  access_token: string;
  refresh_token: string;
  expires_in: number;
}

export interface AuthResponse extends TokenResponse {
  user: User;
}
