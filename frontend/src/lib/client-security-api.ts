import { clientApi } from './client-api';

export type ClientSecuritySession = {
  current: boolean;
  ip_address: string | null;
  user_agent: string | null;
  last_activity_at: string | null;
};

export const getClientSecurity = () => clientApi<{ sessions: ClientSecuritySession[] }>('/security');
