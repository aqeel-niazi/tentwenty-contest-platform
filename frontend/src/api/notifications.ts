import { api } from './client';
import type { AppNotification, NotificationsResponse } from '../types/notifications';

export async function fetchNotifications(page = 1) {
  const { data } = await api.get<NotificationsResponse>('/notifications', { params: { page } });
  return data;
}

export async function markNotificationRead(id: number) {
  const { data } = await api.post<{ data: AppNotification }>(`/notifications/${id}/read`);
  return data.data;
}

export async function markAllNotificationsRead() {
  await api.post('/notifications/read-all');
}
