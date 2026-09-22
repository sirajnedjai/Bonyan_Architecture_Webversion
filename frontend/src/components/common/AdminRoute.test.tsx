import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import type { AuthUser } from '@/types';

const state = vi.hoisted(() => ({ value: { user: null as AuthUser | null, isAuthenticated: false, isLoading: false } }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => state.value }));
import { AdminRoute } from './AdminRoute';

const user = (role: AuthUser['role']): AuthUser => ({ id: '1', name: 'Test', email: 'test@example.test', role });
const renderRoutes = () => render(<MemoryRouter initialEntries={['/admin/analytics']}><Routes><Route element={<AdminRoute />}><Route path="/admin/analytics" element={<div>Admin Analytics</div>} /></Route><Route path="/client/dashboard" element={<div>Client workspace</div>} /><Route path="/office/dashboard" element={<div>Office workspace</div>} /><Route path="/engineer/independent/dashboard" element={<div>Engineer workspace</div>} /></Routes></MemoryRouter>);
describe('AdminRoute', () => {
  it('allows admins into Analytics routes', () => { state.value = { user: user('admin'), isAuthenticated: true, isLoading: false }; renderRoutes(); expect(screen.getByText('Admin Analytics')).not.toBeNull(); });
  it('redirects non-admins through canonical dashboard routing', () => { state.value = { user: user('client'), isAuthenticated: true, isLoading: false }; renderRoutes(); expect(screen.getByText('Client workspace')).not.toBeNull(); });
  it.each(['office','engineer','engineer'] as const)('denies %s from Analytics', (role) => { state.value = { user: user(role), isAuthenticated: true, isLoading: false }; renderRoutes(); expect(screen.queryByText('Admin Analytics')).toBeNull(); });
});
