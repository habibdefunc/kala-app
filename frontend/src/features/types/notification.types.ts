export type NotificationType = 'streak_milestone' | 'daily_reminder' | 'system';

export interface NotificationItem {
  id: string;
  type: NotificationType;
  title: string;
  message: string;
  action_url: string | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface UnreadCountResponse {
  unread_count: number;
}

export interface ReadAllNotificationsResponse {
  updated_count: number;
}
