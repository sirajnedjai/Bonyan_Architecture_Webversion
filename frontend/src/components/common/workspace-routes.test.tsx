import { render, screen } from '@testing-library/react';
import { MemoryRouter, Outlet, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types';

const state = vi.hoisted(() => ({ value: { user: null as AuthUser | null, isAuthenticated: false, isLoading: false } }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => state.value }));

import { ClientRoute } from './ClientRoute';
import { IndependentEngineerRoute } from './IndependentEngineerRoute';
import { OfficeEngineerRoute } from './OfficeEngineerRoute';
import { OfficeRoute } from './OfficeRoute';

const account = (role: AuthUser['role'], engineer_workspace?: AuthUser['engineer_workspace']): AuthUser => ({ id: '1', name: 'Test', email: 'test@example.test', role, engineer_workspace });
const renderRoutes = (entry: string) => render(
  <MemoryRouter initialEntries={[entry]}>
    <Routes>
      <Route element={<OfficeRoute />}><Route path="/office/dashboard" element={<div>Office workspace</div>} /></Route>
      <Route element={<ClientRoute />}><Route path="/client/dashboard" element={<div>Client workspace</div>} /></Route>
      <Route element={<OfficeEngineerRoute />}><Route path="/engineer/office/dashboard" element={<div>Office Engineer workspace</div>} /></Route>
      <Route element={<IndependentEngineerRoute />}><Route path="/engineer/independent/dashboard" element={<div>Independent Engineer workspace</div>} /></Route>
      <Route path="*" element={<Outlet />} />
    </Routes>
  </MemoryRouter>,
);

describe('workspace route guards', () => {
  beforeEach(() => { state.value = { user: null, isAuthenticated: false, isLoading: false }; });

  it('does not mount Office Dashboard for a Client and returns them to their workspace', () => {
    state.value = { user: account('client'), isAuthenticated: true, isLoading: false };
    renderRoutes('/office/dashboard');
    expect(screen.queryByText('Office workspace')).toBeNull();
    expect(screen.getByText('Client workspace')).not.toBeNull();
  });

  it('allows a Client to manually open Client Dashboard', () => {
    state.value = { user: account('client'), isAuthenticated: true, isLoading: false };
    renderRoutes('/client/dashboard');
    expect(screen.getByText('Client workspace')).not.toBeNull();
  });

  it('does not mount Client Dashboard for an Office user', () => {
    state.value = { user: account('office'), isAuthenticated: true, isLoading: false };
    renderRoutes('/client/dashboard');
    expect(screen.queryByText('Client workspace')).toBeNull();
    expect(screen.getByText('Office workspace')).not.toBeNull();
  });

  it('does not mount either workspace while auth is loading', () => {
    state.value = { user: null, isAuthenticated: false, isLoading: true };
    renderRoutes('/office/dashboard');
    expect(screen.getByText('Restoring your session…')).not.toBeNull();
    expect(screen.queryByText('Office workspace')).toBeNull();
  });

  it('redirects an Independent Engineer away from the Office Engineer workspace', () => {
    state.value = { user: account('engineer', 'independent'), isAuthenticated: true, isLoading: false };
    renderRoutes('/engineer/office/dashboard');
    expect(screen.queryByText('Office Engineer workspace')).toBeNull();
    expect(screen.getByText('Independent Engineer workspace')).not.toBeNull();
  });

  it('allows an affiliated engineer with a personal profile to open the personal workspace directly', () => {
    state.value = { user: { ...account('engineer', 'office'), has_personal_workspace: true }, isAuthenticated: true, isLoading: false };
    renderRoutes('/engineer/independent/dashboard');
    expect(screen.getByText('Independent Engineer workspace')).not.toBeNull();
  });

  it('redirects an Office Engineer away from the Independent Engineer workspace', () => {
    state.value = { user: account('engineer', 'office'), isAuthenticated: true, isLoading: false };
    renderRoutes('/engineer/independent/dashboard');
    expect(screen.queryByText('Independent Engineer workspace')).toBeNull();
    expect(screen.getByText('Office Engineer workspace')).not.toBeNull();
  });
});
