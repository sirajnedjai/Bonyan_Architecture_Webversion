import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types';

const auth = vi.hoisted(() => ({ register: vi.fn() }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ register: auth.register }) }));

import { RegisterPage } from './RegisterPage';

const account = (role: AuthUser['role'], engineer_workspace?: AuthUser['engineer_workspace']): AuthUser => ({
  id: '1', name: 'New user', email: 'new@example.test', role, engineer_workspace,
});

const Location = () => <output data-testid="location">{useLocation().pathname}</output>;
const renderPage = () => render(
  <MemoryRouter initialEntries={['/register']}>
    <Routes>
      <Route path="/register" element={<RegisterPage />} />
      <Route path="*" element={<Location />} />
    </Routes>
  </MemoryRouter>,
);

const submit = (role: 'client' | 'office' | 'engineer') => {
  fireEvent.change(screen.getByLabelText('Full name'), { target: { value: 'New user' } });
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'new@example.test' } });
  fireEvent.change(screen.getByLabelText('Account type'), { target: { value: role } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPassword1' } });
  fireEvent.change(screen.getByLabelText('Confirm password'), { target: { value: 'StrongPassword1' } });
  fireEvent.click(screen.getByRole('button', { name: 'Register' }));
};

describe('RegisterPage routing', () => {
  beforeEach(() => auth.register.mockReset());

  it.each([
    ['client', account('client'), '/client/dashboard'],
    ['office', account('office'), '/office/dashboard'],
    ['engineer', account('engineer', 'independent'), '/engineer/independent/dashboard'],
  ] as const)('routes a new %s account to its canonical workspace without visiting the legacy dashboard', async (role, user, destination) => {
    auth.register.mockResolvedValueOnce(user);
    renderPage();
    submit(role);

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(destination));
    expect(screen.getByTestId('location').textContent).not.toBe('/dashboard');
    expect(auth.register).toHaveBeenCalledTimes(1);
  });

  it('uses the authenticated user workspace rather than the selected registration role', async () => {
    // This represents the authoritative /api/me response after registration.
    auth.register.mockResolvedValueOnce(account('engineer', 'office'));
    renderPage();
    submit('engineer');

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe('/engineer/office/dashboard'));
  });

  it('does not route an unresolved engineer to an unrelated workspace', async () => {
    auth.register.mockResolvedValueOnce(account('engineer', 'unresolved'));
    renderPage();
    submit('engineer');

    expect(await screen.findByText(/workspace could not be resolved/i)).not.toBeNull();
    expect(screen.queryByTestId('location')).toBeNull();
  });
});
