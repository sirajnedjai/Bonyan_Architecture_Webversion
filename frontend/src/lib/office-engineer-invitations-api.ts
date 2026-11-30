import { officeApi, OfficeApiError, officeMutation } from '@/lib/office-api';

export interface OfficeEngineerInvitation {
  id: number;
  name: string;
  email: string;
  specialization: string | null;
  phone: string | null;
  status: 'pending' | 'accepted' | 'cancelled' | 'declined';
  expires_at: string;
  created_at: string;
}

export interface CreateOfficeEngineerInvitationPayload {
  name: string;
  email: string;
  specialization?: string;
  phone?: string;
}
export type InvitationEligibility = { status: 'new_email'|'existing_independent_engineer'|'already_in_same_office'|'affiliated_with_another_office'|'incompatible_account_role'|'active_invitation_exists'; message?: string; engineer?: { name: string; specialization: string | null } };
export const checkOfficeEngineerInvitationEmail = (email: string) => officeMutation<InvitationEligibility>('/engineer-invitations/check-email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email }) });

export interface Pagination<T> {
  data: T[];
  total: number;
  current_page: number;
  last_page: number;
}

export const listOfficeEngineerInvitations = (status = 'pending') => officeApi<{ invitations: Pagination<OfficeEngineerInvitation> }>(`/engineer-invitations?status=${encodeURIComponent(status)}`);

export const createOfficeEngineerInvitation = (payload: CreateOfficeEngineerInvitationPayload) => officeMutation<{ invitation: OfficeEngineerInvitation }>('/engineer-invitations', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(payload),
});

export const cancelOfficeEngineerInvitation = (id: number) => officeMutation<{ invitation: OfficeEngineerInvitation }>(`/engineer-invitations/${id}/cancel`, { method: 'PATCH' });

export { OfficeApiError };
