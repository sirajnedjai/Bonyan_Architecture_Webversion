import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types';

const auth = vi.hoisted(() => ({ login: vi.fn() }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ login: auth.login }) }));

import { LoginPage } from './LoginPage';

const account = (role: AuthUser['role'], engineer_workspace?: AuthUser['engineer_workspace']): AuthUser => ({
  id: '1', name: 'User', email: 'user@example.test', role, engineer_workspace,
});
const Location = () => <output data-testid="location">{useLocation().pathname}</output>;

const renderPage = () => render(
  <MemoryRouter initialEntries={['/login']}>
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<Location />} />
    </Routes>
  </MemoryRouter>,
);

describe('LoginPage routing', () => {
  beforeEach(() => auth.login.mockReset());

  it.each([
    [account('admin'), '/admin/dashboard'],
    [account('client'), '/client/dashboard'],
    [account('office'), '/office/dashboard'],
    [account('engineer', 'independent'), '/engineer/independent/dashboard'],
    [account('engineer', 'office'), '/engineer/office/dashboard'],
  ])('keeps the canonical destination for an authenticated user', async (user, destination) => {
    auth.login.mockResolvedValueOnce(user);
    renderPage();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));

    await waitFor(() => expect(screen.getByTestId('location').textContent).toBe(destination));
  });

  it('renders safe authentication and unexpected failure messages', async () => {
    auth.login.mockRejectedValueOnce(new Error('Incorrect email or password.'));
    renderPage();
    fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.test' } });
    fireEvent.change(screen.getByLabelText('Password'), { target: { value: 'StrongPassword1' } });
    fireEvent.click(screen.getByRole('button', { name: 'Login' }));
    expect(await screen.findByText('Incorrect email or password.')).not.toBeNull();
  });
});
