import { OfficeApiError } from './office-api';

type ErrorPayload = { message?: string; errors?: Record<string, string[]> };

const call = async <T>(path: string, init: RequestInit = {}) => {
  const response = await fetch(`/api/engineer/independent${path}`, { credentials: 'include', headers: { Accept: 'application/json', ...init.headers }, ...init });
  const text = await response.text();
  const payload = text ? JSON.parse(text) as T & ErrorPayload : null;
  if (!response.ok) throw new OfficeApiError(payload?.message ?? `Request failed (${response.status}).`, response.status, payload?.errors);
  return payload as T;
};

export const independentApi = <T,>(path: string) => call<T>(path);
export const independentDownload = (path: string) =>
  fetch(`/api/engineer/independent${path}`, {
    credentials: 'include',
    headers: { Accept: 'application/octet-stream, application/json' },
  });
export const independentMutation = async <T>(path: string, init: RequestInit) => {
  const response = await fetch('/api/csrf-token', { credentials: 'include' });
  const { token } = await response.json() as { token: string };
  return call<T>(path, { ...init, headers: { 'X-CSRF-TOKEN': token, ...init.headers } });
};
