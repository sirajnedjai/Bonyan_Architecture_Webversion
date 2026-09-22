import { clientApi, clientMutation } from './client-api';

export type ClientNotification = {
  id: number;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string | null;
};

export const listClientNotifications = () => clientApi<{ notifications: { data: ClientNotification[] } }>('/notifications');
export const readClientNotification = (id: number) => clientMutation<{ notification: ClientNotification }>(`/notifications/${id}/read`, { method: 'PUT' });
