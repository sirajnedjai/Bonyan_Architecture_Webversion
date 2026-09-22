import { independentApi, independentMutation } from './independent-engineer-api';

export type IndependentNotification = { id: number; type: string; title: string; body: string | null; read_at: string | null; created_at: string | null };
export const listIndependentNotifications = () => independentApi<{ notifications: { data: IndependentNotification[] } }>('/notifications');
export const readIndependentNotification = (id: number) => independentMutation<{ notification: IndependentNotification }>(`/notifications/${id}/read`, { method: 'PUT' });
