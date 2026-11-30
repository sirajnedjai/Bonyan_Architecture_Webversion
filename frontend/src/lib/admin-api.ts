import type { AdminOfficeVerification, AdminVerificationAccountPage, AdminVerificationDetail, AdminVerificationSummary } from '@/types/admin-verification';
import type { AdminDashboard, AdminProfile, AdminSession } from '@/types/admin-account';
import type { AdminManagedUser, AdminManagedUserPage } from '@/types/admin-account';
import type { AdminAnalyticsOverview, AdminAnalyticsRange } from '@/types/admin-analytics';

export class AdminApiError extends Error { constructor(message: string, public readonly status?: number) { super(message); } }
const adminApi = async <T,>(path: string, init: RequestInit = {}): Promise<T> => {
  const response = await fetch(`/api/admin${path}`, { credentials: 'include', ...init, headers: { Accept: 'application/json', ...init.headers } });
  const contentType = response.headers.get('content-type') ?? '';
  const payload: { message?: string } | null = contentType.includes('application/json') ? await response.json() as { message?: string } : null;
  if (!response.ok) throw new AdminApiError(payload?.message ?? `Unable to complete this request (${response.status}).`, response.status);
  if (!contentType.includes('application/json')) throw new AdminApiError('The Admin service returned an unexpected response.', response.status);
  return payload as T;
};
const decision = async <T,>(path: string, method: 'PATCH' | 'PUT' | 'POST' = 'PATCH', body?: unknown): Promise<T> => { const csrf = await fetch('/api/csrf-token', { credentials: 'include', headers: { Accept: 'application/json' } }); const payload = await csrf.json() as { token?: string }; if (!csrf.ok || !payload.token) throw new AdminApiError('Unable to initialize a secure request.', csrf.status); return adminApi<T>(path, { method, headers: { 'Content-Type': 'application/json', 'X-CSRF-TOKEN': payload.token }, body: body === undefined ? undefined : JSON.stringify(body) }); };
export type AdminSupportReply = { id: number; body: string; sender: { name: string; type: 'client' | 'support' }; created_at: string | null };
export type AdminSupportTicket = { id: number; reference: string; subject: string; status: string; priority: string; client: { name: string }; replies_count: number; created_at: string | null; updated_at: string | null; body?: string; replies?: AdminSupportReply[] };
export const getAdminSupportTickets = (page = 1) => adminApi<{ tickets: { data: AdminSupportTicket[]; current_page: number; last_page: number } }>(`/support?page=${page}`);
export const getAdminSupportTicket = (id: string) => adminApi<{ ticket: AdminSupportTicket }>(`/support/${encodeURIComponent(id)}`);
export const replyAdminSupportTicket = (id: string, body: string) => decision<{ ticket: AdminSupportTicket }>(`/support/${encodeURIComponent(id)}/replies`, 'POST', { body });
export const updateAdminSupportStatus = (id: string, status: string) => decision<{ ticket: AdminSupportTicket }>(`/support/${encodeURIComponent(id)}/status`, 'PATCH', { status });
export const getAdminVerifications = () => adminApi<{ verifications: AdminVerificationSummary[] }>('/verifications');
export const getAdminVerification = (id: string) => adminApi<{ verification: AdminVerificationDetail }>(`/verifications/${id}`);
export const approveAdminVerification = (id: string) => decision<{ verification: AdminVerificationDetail }>(`/verifications/${id}/approve`);
export const rejectAdminVerification = (id: string) => decision<{ verification: AdminVerificationDetail }>(`/verifications/${id}/reject`);
export const manualVerifyAdminVerification = (id: number) => decision<{ verification: AdminVerificationDetail }>(`/verifications/${id}/manual-verify`);
export const getAdminOfficeVerifications = () => adminApi<{ verifications: AdminOfficeVerification[] }>('/verifications/offices');
export const getAdminVerificationAccounts = (filters: { account_type?: string; verification_status?: string; page?: number } = {}) => {
  const query = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => { if (value !== undefined && value !== '') query.set(key, String(value)); });
  return adminApi<{ accounts: AdminVerificationAccountPage }>(`/verifications/accounts${query.size ? `?${query}` : ''}`);
};
export const getAdminOfficeVerification = (id: string) => adminApi<{ verification: AdminOfficeVerification }>(`/verifications/offices/${id}`);
export const approveAdminOfficeVerification = (id: string) => decision<{ verification: AdminOfficeVerification }>(`/verifications/offices/${id}/approve`);
export const rejectAdminOfficeVerification = (id: string) => decision<{ verification: AdminOfficeVerification }>(`/verifications/offices/${id}/reject`);
export const manualVerifyAdminOfficeVerification = (id: number) => decision<{ verification: AdminOfficeVerification }>(`/verifications/offices/${id}/manual-verify`);
export const getAdminDashboard = () => adminApi<AdminDashboard>('/dashboard');
export const getAdminProfile = () => adminApi<{ profile: AdminProfile }>('/profile');
export const updateAdminProfile = (input: Pick<AdminProfile, 'name' | 'phone'>) => decision<{ profile: AdminProfile }>('/profile', 'PUT', input);
export const getAdminSecurity = () => adminApi<{ sessions: AdminSession[] }>('/security');
export const updateAdminPassword = (input: { current_password: string; password: string; password_confirmation: string }) => decision<{ message: string; other_sessions_revoked: number }>('/security/password', 'PUT', input);
export const getAdminUsers = (filters: { account_type?: string; page?: number; search?: string } = {}) => { const query = new URLSearchParams(); Object.entries(filters).forEach(([key,value])=>{if(value)query.set(key,String(value));}); return adminApi<{users:AdminManagedUserPage}>(`/users${query.size?`?${query}`:''}`); };
export const updateAdminUser = (id:number, input:Record<string,string|null>) => decision<{user:AdminManagedUser}>(`/users/${id}`,'PUT',input);
export const setAdminUserActive = (id:number, active:boolean) => decision<{user:AdminManagedUser}>(`/users/${id}/${active?'reactivate':'deactivate'}`);
export const getAdminAnalytics = async (range: AdminAnalyticsRange): Promise<AdminAnalyticsOverview> => { const value = await adminApi<AdminAnalyticsOverview>(`/analytics/overview?range=${range}`); if (!value || typeof value !== 'object' || !value.summary || !Array.isArray(value.user_growth) || !Array.isArray(value.project_funnel)) throw new AdminApiError('The Analytics service returned an unexpected response.'); return value; };
