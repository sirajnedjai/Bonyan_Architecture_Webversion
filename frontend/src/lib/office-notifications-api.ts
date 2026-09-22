import { officeApi, officeMutation } from './office-api';

export type OfficeNotification = {
  id: number;
  type: string;
  title: string;
  body: string | null;
  read_at: string | null;
  created_at: string | null;
};

type Paginated<T> = { data: T[] };

export const listOfficeNotifications = () => officeApi<{ notifications: Paginated<OfficeNotification> }>('/notifications');
export const markOfficeNotificationRead = (id: number) => officeMutation<{ notification: OfficeNotification }>(`/notifications/${id}/read`, { method: 'PUT' });
