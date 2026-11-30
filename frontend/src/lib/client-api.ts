export class ClientApiError extends Error {
  constructor(message: string, public readonly status?: number, public readonly errors?: Record<string, string[]>) {
    super(message);
  }
}

export const clientApi = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const { headers, ...requestInit } = init;
  const response = await fetch(`/api/client${path}`, {
    credentials: 'include',
    ...requestInit,
    headers: { Accept: 'application/json', ...headers },
  });
  const contentType = response.headers.get('content-type') ?? '';
  const body = await response.text();
  const payload = contentType.includes('application/json') && body ? JSON.parse(body) as T & { message?: string; errors?: Record<string, string[]> } : null;

  if (!response.ok) throw new ClientApiError(payload?.message ?? `Unable to load this client resource (${response.status}).`, response.status, payload?.errors);
  if (!contentType.includes('application/json')) throw new ClientApiError('The client service returned an unexpected response.', response.status);

  return payload as T;
};

export const clientMutation = async <T>(path: string, init: RequestInit): Promise<T> => {
  const csrfResponse = await fetch('/api/csrf-token', {
    credentials: 'include',
    headers: { Accept: 'application/json' },
  });
  const csrf = await csrfResponse.json() as { token?: string };

  if (!csrfResponse.ok || !csrf.token) throw new ClientApiError('Unable to prepare this request.', csrfResponse.status);

  return clientApi<T>(path, {
    ...init,
    headers: { 'X-CSRF-TOKEN': csrf.token, ...init.headers },
  });
};

export const clientDownload = (path: string) =>
  fetch(`/api/client${path}`, {
    credentials: 'include',
    headers: { Accept: 'application/octet-stream, application/json' },
  });
