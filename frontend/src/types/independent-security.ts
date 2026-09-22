export type IndependentSecurityDevice = {
  browser: string;
  platform: string;
  label: string;
};

export type IndependentSecuritySession = {
  id: string;
  current: boolean;
  ip_address: string | null;
  last_activity_at: string;
  device: IndependentSecurityDevice;
};

export type IndependentSecurityEventType =
  | 'password_changed'
  | 'session_revoked'
  | 'other_sessions_revoked';

export type IndependentSecurityEvent = {
  id: number;
  type: IndependentSecurityEventType;
  occurred_at: string;
  ip_address: string | null;
  actor: { name: string } | null;
  device: IndependentSecurityDevice | null;
  details: { revoked_count?: number };
};

export type IndependentSecurityPagination = {
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type IndependentSecurityResponse = {
  sessions: IndependentSecuritySession[];
  security_events: {
    data: IndependentSecurityEvent[];
    pagination: IndependentSecurityPagination;
  };
  timezone: string;
};

export type IndependentPasswordUpdateInput = {
  current_password: string;
  password: string;
  password_confirmation: string;
};

export type IndependentPasswordUpdateResponse = {
  message: string;
  other_sessions_revoked: number;
};
