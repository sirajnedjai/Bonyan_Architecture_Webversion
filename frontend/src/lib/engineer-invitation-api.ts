export interface EngineerInvitationSetup {
  name: string;
  email: string;
  specialization: string | null;
  phone: string | null;
  office_name: string;
  expires_at: string;
  requires_account_setup: boolean;
  requires_authentication?: boolean;
  requires_policy_acknowledgement?: boolean;
  can_accept_as_current_user?: boolean;
}

export class EngineerInvitationApiError extends Error {
  constructor(message: string, public readonly status: number, public readonly errors?: Record<string, string[]>) {
    super(message);
  }
}

const parse = async <T>(response: Response): Promise<T> => {
  const body = await response.text();
  let data: (T & { message?: string; errors?: Record<string, string[]> }) | null = null;

  if (body) {
    try {
      data = JSON.parse(body) as T & { message?: string; errors?: Record<string, string[]> };
    } catch {
      throw new EngineerInvitationApiError('We could not process this invitation.', response.status);
    }
  }

  if (!response.ok) {
    throw new EngineerInvitationApiError(data?.message ?? 'We could not process this invitation.', response.status, data?.errors);
  }

  return data as T;
};

const csrfHeaders = async (): Promise<Record<string, string>> => {
  const response = await fetch('/api/csrf-token', { credentials: 'include', headers: { Accept: 'application/json' } });
  const data = await parse<{ token: string }>(response);

  return { 'X-CSRF-TOKEN': data.token };
};

export const getEngineerInvitation = async (token: string): Promise<EngineerInvitationSetup> => {
  const data = await parse<{ invitation: EngineerInvitationSetup }>(await fetch(`/api/engineer-invitations/${encodeURIComponent(token)}`, {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  }));

  return data.invitation;
};

export const acceptEngineerInvitation = async (token: string, password: string, passwordConfirmation: string, policyAcknowledged = false): Promise<void> => {
  const csrf = await csrfHeaders();
  await parse(await fetch(`/api/engineer-invitations/${encodeURIComponent(token)}/accept`, {
    method: 'POST',
    credentials: 'include',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...csrf },
    body: JSON.stringify({ password, password_confirmation: passwordConfirmation, policy_acknowledged: policyAcknowledged }),
  }));
};

export const getReceivedEngineerInvitation = async (id: string): Promise<EngineerInvitationSetup> => {
  const data = await parse<{ invitation: EngineerInvitationSetup }>(await fetch(`/api/engineer/independent/invitations/${encodeURIComponent(id)}`, { credentials: 'include', headers: { Accept: 'application/json' } }));
  return data.invitation;
};
export const acceptReceivedEngineerInvitation = async (id: string, acknowledged: boolean): Promise<void> => {
  const csrf = await csrfHeaders();
  await parse(await fetch(`/api/engineer/independent/invitations/${encodeURIComponent(id)}/accept`, { method: 'POST', credentials: 'include', headers: { Accept: 'application/json', 'Content-Type': 'application/json', ...csrf }, body: JSON.stringify({ policy_acknowledged: acknowledged }) }));
};
