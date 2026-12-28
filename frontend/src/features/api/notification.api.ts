import { apiClient } from '@/lib/api-client';
import type { ApiResponse, PaginatedResponse } from '@/types/api';
import type {
  NotificationItem,
  ReadAllNotificationsResponse,
  UnreadCountResponse,
} from '@/features/types/notification.types';

export const notificationApi = {
  async getNotifications(
    params?: { unread_only?: boolean; page?: number; size?: number },
    signal?: AbortSignal,
  ): Promise<PaginatedResponse<NotificationItem>> {
    const res = await apiClient.get<PaginatedResponse<NotificationItem>>('/api/notifications', {
      params,
      signal,
    });
    return res.data;
  },

  async getUnreadCount(signal?: AbortSignal): Promise<UnreadCountResponse> {
    const res = await apiClient.get<ApiResponse<UnreadCountResponse>>(
      '/api/notifications/unread-count',
      { signal },
    );
    return res.data.data;
  },

  async markAsRead(id: string): Promise<NotificationItem> {
    const res = await apiClient.patch<ApiResponse<NotificationItem>>(
      `/api/notifications/${id}/read`,
    );
    return res.data.data;
  },

  async markAllAsRead(): Promise<ReadAllNotificationsResponse> {
    const res = await apiClient.patch<ApiResponse<ReadAllNotificationsResponse>>(
      '/api/notifications/read-all',
    );
    return res.data.data;
  },

  async deleteNotification(id: string): Promise<boolean> {
    const res = await apiClient.delete<ApiResponse<boolean>>(`/api/notifications/${id}`);
    return res.data.data;
  },
};
