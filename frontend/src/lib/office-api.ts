export class OfficeApiError extends Error {
  constructor(message: string, public readonly status?: number, public readonly errors?: Record<string, string[]>, public readonly payload?: Record<string, unknown>) {
    super(message);
  }
}

export const officeApi = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
  const { headers, ...requestInit } = init;
  const response = await fetch(`/api/office${path}`, {
    credentials: 'include',
    ...requestInit,
    headers: { Accept: 'application/json', ...headers },
  });
  const contentType = response.headers.get('content-type') ?? '';
  const body = await response.text();
  const payload = contentType.includes('application/json') && body ? JSON.parse(body) as T & { message?: string; errors?: Record<string, string[]> } : null;

  if (!response.ok) {
    throw new OfficeApiError(payload?.message ?? `Unable to load this workspace resource (${response.status}).`, response.status, payload?.errors, payload ?? undefined);
  }
  if (!contentType.includes('application/json')) {
    throw new OfficeApiError('The workspace service returned an unexpected response.', response.status);
  }

  return payload as T;
};

export const officeMutation = async <T>(path: string, init: RequestInit): Promise<T> => {
  const csrf = await fetch('/api/csrf-token', { credentials: 'include', headers: { Accept: 'application/json' } });
  const tokenPayload = await csrf.json() as { token?: string };
  if (!csrf.ok || !tokenPayload.token) throw new OfficeApiError('Unable to initialize a secure request.', csrf.status);
  return officeApi<T>(path, { ...init, headers: { 'X-CSRF-TOKEN': tokenPayload.token, ...init.headers } });
};
