import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ isAuthenticated: false, user: null, refreshUser: vi.fn() }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ ...auth, isLoading: false }) }));

import { EngineerInvitationSetupPage } from './EngineerInvitationSetupPage';

const invitation = { invitation: { name: 'Meriem Engineer', email: 'meriem@example.test', specialization: 'Civil Engineering', phone: '0550000000', office_name: 'Atlas Engineering', expires_at: '2026-09-03T10:00:00Z' } };
const response = (status: number, body: unknown) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const renderPage = () => render(<MemoryRouter initialEntries={['/engineer-invitations/setup-token']}><Routes><Route path="/engineer-invitations/:token" element={<EngineerInvitationSetupPage />} /><Route path="/login" element={<div>Login page</div>} /></Routes></MemoryRouter>);

describe('EngineerInvitationSetupPage', () => {
  beforeEach(() => {
    auth.isAuthenticated = false;
    auth.user = null;
    vi.restoreAllMocks();
  });

  it('loads a valid invitation and activates only after a successful API response', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, invitation))
      .mockResolvedValueOnce(response(200, { token: 'csrf' }))
      .mockResolvedValueOnce(response(201, { message: 'created' }));
    renderPage();

    expect(await screen.findByText('Complete your Engineer Account')).not.toBeNull();
    expect(screen.getAllByText('Atlas Engineering')).not.toHaveLength(0);
    fireEvent.change(screen.getByLabelText('Create Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Activate Account' }));

    expect(await screen.findByText('Account activated')).not.toBeNull();
    expect(fetchMock).toHaveBeenCalledTimes(3);
    expect(screen.getByRole('link', { name: 'Go to Login' })).not.toBeNull();
  });

  it('requires acknowledgement for an existing engineer and submits without password fields', async () => {
    auth.isAuthenticated = true;
    auth.refreshUser.mockResolvedValue({ id: '1', role: 'engineer', engineer_workspace: 'office' });
    const fetchMock = vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, { invitation: { ...invitation.invitation, requires_account_setup: false, can_accept_as_current_user: true, requires_policy_acknowledgement: true } }))
      .mockResolvedValueOnce(response(200, { token: 'csrf' }))
      .mockResolvedValueOnce(response(201, { message: 'accepted' }));
    renderPage();
    const button = await screen.findByRole('button', { name: 'Accept Invitation' });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    expect(screen.queryByLabelText('Create Password')).toBeNull();
    fireEvent.click(screen.getByRole('checkbox'));
    fireEvent.click(button);
    await waitFor(() => expect(fetchMock).toHaveBeenCalledTimes(3));
    expect(JSON.parse(String(fetchMock.mock.calls[2][1]?.body)).policy_acknowledged).toBe(true);
  });

  it.each([
    [404, 'Invitation not found'],
    [410, 'This invitation is no longer valid'],
    [409, 'This invitation has already been used'],
  ])('shows a safe state for invitation status %s', async (status, title) => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(status, { message: 'Internal detail' }));
    renderPage();
    expect(await screen.findByText(title)).not.toBeNull();
    expect(screen.queryByLabelText('Create Password')).toBeNull();
  });

  it('shows client-side password confirmation feedback and does not submit', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(200, invitation));
    renderPage();
    await screen.findByText('Complete your Engineer Account');
    fireEvent.change(screen.getByLabelText('Create Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'DifferentPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Activate Account' }));
    await waitFor(() => expect(screen.getByText('Passwords do not match.')).not.toBeNull());
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('maps backend password validation errors to the password field', async () => {
    vi.spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce(response(200, invitation))
      .mockResolvedValueOnce(response(200, { token: 'csrf' }))
      .mockResolvedValueOnce(response(422, { errors: { password: ['The password does not meet the required policy.'] } }));
    renderPage();
    await screen.findByText('Complete your Engineer Account');
    fireEvent.change(screen.getByLabelText('Create Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.change(screen.getByLabelText('Confirm Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Activate Account' }));

    expect(await screen.findByText('The password does not meet the required policy.')).not.toBeNull();
  });
});
