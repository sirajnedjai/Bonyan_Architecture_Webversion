import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';

const mocks = vi.hoisted(() => ({ get: vi.fn(), password: vi.fn(), revoke: vi.fn(), revokeAll: vi.fn(), logout: vi.fn() }));
vi.mock('@/lib/office-security-api', async () => ({
  ...(await vi.importActual<typeof import('@/lib/office-security-api')>('@/lib/office-security-api')),
  getOfficeSecurity: mocks.get, changeOfficePassword: mocks.password, revokeOfficeSession: mocks.revoke, revokeAllOtherOfficeSessions: mocks.revokeAll,
}));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ logout: mocks.logout }) }));
import { OfficeSecurityPage } from './OfficeSecurityPage';

const response = {
  timezone: 'Africa/Algiers',
  sessions: [
    { id: 'safe-current-ref', current: true, ip_address: '127.0.0.1', user_agent: 'Mozilla/5.0 secret UA', last_activity_at: '2026-09-05T20:42:00Z', device: { browser: 'Chrome', platform: 'Linux', label: 'Chrome on Linux' } },
    { id: 'safe-other-ref', current: false, ip_address: '10.0.0.2', user_agent: 'Mozilla/5.0 other UA', last_activity_at: '2026-09-05T19:42:00Z', device: { browser: 'Safari', platform: 'iPhone', label: 'Safari on iPhone' } },
  ],
  security_events: { data: [{ id: 1, type: 'other_sessions_revoked' as const, occurred_at: '2026-09-05T20:42:00Z', ip_address: '127.0.0.1', actor: { name: 'Office Owner' }, device: { browser: 'Chrome', platform: 'Linux', label: 'Chrome on Linux' }, details: { sessions_revoked: 2 } }], pagination: { current_page: 1, last_page: 2, per_page: 30, total: 31 } },
};
const renderPage = () => render(<MemoryRouter><OfficeSecurityPage /></MemoryRouter>);

describe('OfficeSecurityPage', () => {
  beforeEach(() => {
    Object.values(mocks).forEach((mock) => mock.mockReset());
    mocks.get.mockResolvedValue(response);
    mocks.password.mockResolvedValue({ message: 'Password updated.', other_sessions_revoked: 2 });
    mocks.revoke.mockResolvedValue({ message: 'Session revoked.' });
    mocks.revokeAll.mockResolvedValue({ message: 'Other sessions revoked.', sessions_revoked: 1 });
    mocks.logout.mockResolvedValue(undefined);
  });
  afterEach(cleanup);

  it('renders Account Security, canonical password guidance, safe sessions, and activity', async () => {
    renderPage();
    expect(await screen.findByRole('heading', { name: 'Account Security' })).toBeTruthy();
    expect(screen.getByText(/At least one uppercase letter/)).toBeTruthy();
    expect(screen.getByLabelText('Current Password')).toHaveProperty('autocomplete', 'current-password');
    expect(screen.getAllByText('Chrome on Linux').length).toBeGreaterThan(0);
    expect(screen.getByText('Current session')).toBeTruthy();
    expect(screen.getByText('Safari on iPhone')).toBeTruthy();
    expect(screen.queryByText('Password changed')).toBeNull();
    expect(screen.getByText('Other sessions signed out')).toBeTruthy();
    expect(screen.queryByText('Mozilla/5.0 secret UA')).toBeNull();
    expect(screen.queryByText('safe-current-ref')).toBeNull();
    expect(screen.getAllByText('Times shown in Africa/Algiers')).toHaveLength(2);
  });

  it('prevents mismatched confirmation and submits canonical fields on success', async () => {
    renderPage(); await screen.findByText('Change Password');
    fireEvent.change(screen.getByLabelText('Current Password'), { target: { value: 'CurrentPassword1' } });
    fireEvent.change(screen.getByLabelText('New Password'), { target: { value: 'AnotherPassword1' } });
    const confirmation = document.querySelector<HTMLInputElement>('input[name="password_confirmation"]');
    if (!confirmation) throw new Error('Confirmation input missing');
    fireEvent.change(confirmation, { target: { value: 'different' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    expect(await screen.findByText('Passwords do not match.')).toBeTruthy();
    expect(mocks.password).not.toHaveBeenCalled();
    fireEvent.change(confirmation, { target: { value: 'AnotherPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Update Password' }));
    await waitFor(() => expect(mocks.password).toHaveBeenCalledWith({ current_password: 'CurrentPassword1', password: 'AnotherPassword1', password_confirmation: 'AnotherPassword1' }));
    expect(await screen.findByText('Password updated successfully. Signed out 2 other sessions.')).toBeTruthy();
    expect((screen.getByLabelText('New Password') as HTMLInputElement).value).toBe('');
  });

  it('requires confirmation before signing out another session and refreshes safely', async () => {
    renderPage(); await screen.findByText('Safari on iPhone');
    fireEvent.click(screen.getAllByRole('button', { name: 'Sign out' })[1]);
    expect(screen.getByRole('dialog', { name: 'Sign out this session?' })).toBeTruthy();
    expect(mocks.revoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out' }));
    await waitFor(() => expect(mocks.revoke).toHaveBeenCalledWith('safe-other-ref'));
    expect(await screen.findByText('Session signed out.')).toBeTruthy();
  });

  it('uses pagination and the revoke-all confirmation', async () => {
    renderPage(); await screen.findByText('Sign out all other sessions');
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(mocks.get).toHaveBeenLastCalledWith(2));
    fireEvent.click(screen.getByRole('button', { name: 'Sign out all other sessions' }));
    expect(screen.getByRole('dialog', { name: 'Sign out all other sessions?' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Sign Out Other Sessions' }));
    await waitFor(() => expect(mocks.revokeAll).toHaveBeenCalled());
  });

  it('shows a safe retryable load error', async () => {
    mocks.get.mockRejectedValueOnce(new Error('SQLSTATE secret'));
    renderPage();
    expect(await screen.findByText('Unable to load account security.')).toBeTruthy();
    expect(screen.queryByText('SQLSTATE secret')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    await waitFor(() => expect(mocks.get).toHaveBeenCalledTimes(2));
  });
});
