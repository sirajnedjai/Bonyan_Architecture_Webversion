async function post(path: string, body: Record<string, string>): Promise<void> {
  const csrf = await fetch('/api/csrf-token', { credentials: 'include', headers: { Accept: 'application/json' } });
  if (!csrf.ok) throw new Error('Unable to start a secure request. Please try again.');
  const { token } = await csrf.json() as { token?: string };
  if (!token) throw new Error('Unable to start a secure request. Please try again.');
  const response = await fetch(path, {
    method: 'POST', credentials: 'include',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'X-CSRF-TOKEN': token },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    if (response.status === 429) throw new Error('Too many attempts. Please try again later.');
    if (response.status === 422 && path === '/api/reset-password') throw new Error('The link or information is invalid. Check your password or request a new link.');
    throw new Error('Unable to complete your request. Please try again.');
  }
}

export const requestPasswordReset = (email: string) => post('/api/forgot-password', { email });
export const resetPassword = (token: string, email: string, password: string, password_confirmation: string) =>
  post('/api/reset-password', { token, email, password, password_confirmation });
