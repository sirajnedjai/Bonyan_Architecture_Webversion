import { independentApi, independentMutation } from './independent-engineer-api';

export type IndependentNotification = { id: number; type: string; title: string; body: string | null; read_at: string | null; created_at: string | null; invitation?: { id: number; office_name: string; office_verified: boolean; status: string; created_at: string | null; expires_at: string | null } | null };
export const listIndependentNotifications = () => independentApi<{ notifications: { data: IndependentNotification[] }; unread_count?: number }>('/notifications');
export const readIndependentNotification = (id: number) => independentMutation<{ notification: IndependentNotification }>(`/notifications/${id}/read`, { method: 'PUT' });

export const declineIndependentInvitation = (id: number) => independentMutation<{ message: string }>(`/invitations/${id}/decline`, { method: 'POST' });
