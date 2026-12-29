import type { NotificationList } from '@restaurant/shared';
import { http } from '@/lib/http-client';

export const notificationApi = {
  list: () => http.get<NotificationList>('/notifications'),
  markAsRead: (id: number) => http.post(`/notifications/${id}/read`),
  markAllAsRead: () => http.post('/notifications/read-all'),
};
