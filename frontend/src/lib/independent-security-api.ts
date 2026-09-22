import { independentApi, independentMutation } from './independent-engineer-api';
import type {
  IndependentPasswordUpdateInput,
  IndependentPasswordUpdateResponse,
  IndependentSecurityResponse,
} from '@/types/independent-security';

export const getIndependentSecurity = (page = 1) =>
  independentApi<IndependentSecurityResponse>(`/security?page=${page}`);

export const updateIndependentPassword = (input: IndependentPasswordUpdateInput) =>
  independentMutation<IndependentPasswordUpdateResponse>('/security/password', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

export const revokeIndependentSession = (id: string) =>
  independentMutation<{ message: string }>(`/security/sessions/${encodeURIComponent(id)}`, { method: 'DELETE' });

export const revokeAllIndependentOtherSessions = () =>
  independentMutation<{ message: string; sessions_revoked: number }>('/security/sessions', { method: 'DELETE' });
