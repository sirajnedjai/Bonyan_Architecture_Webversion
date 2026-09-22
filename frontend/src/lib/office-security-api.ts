import { officeApi, officeMutation } from './office-api';

export type OfficeSecurityDevice = { browser: string; platform: string; label: string };
export type OfficeSecuritySession = {
  id: string;
  current: boolean;
  ip_address: string | null;
  user_agent: string;
  last_activity_at: string;
  device: OfficeSecurityDevice;
};
export type OfficeSecurityEvent = {
  id: number;
  type: 'password_changed' | 'session_revoked' | 'other_sessions_revoked';
  occurred_at: string;
  ip_address: string | null;
  actor: { name: string } | null;
  device: OfficeSecurityDevice;
  details: { sessions_revoked?: number } | null;
};
export type OfficeSecurityEventsPage = {
  data: OfficeSecurityEvent[];
  pagination: { current_page: number; last_page: number; per_page: number; total: number };
};
export type OfficeSecurityResponse = {
  sessions: OfficeSecuritySession[];
  security_events: OfficeSecurityEventsPage;
  timezone: string;
};
export type OfficePasswordChangeInput = {
  current_password: string;
  password: string;
  password_confirmation: string;
};
export type OfficePasswordChangeResult = { message: string; other_sessions_revoked: number };

export const getOfficeSecurity = (page = 1) =>
  officeApi<OfficeSecurityResponse>(`/security?page=${page}`);
export const changeOfficePassword = (input: OfficePasswordChangeInput) =>
  officeMutation<OfficePasswordChangeResult>('/security/password', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input),
  });
export const revokeOfficeSession = (sessionId: string) =>
  officeMutation<{ message: string }>(`/security/sessions/${encodeURIComponent(sessionId)}`, { method: 'DELETE' });
export const revokeAllOtherOfficeSessions = () =>
  officeMutation<{ message: string; sessions_revoked: number }>('/security/sessions', { method: 'DELETE' });
