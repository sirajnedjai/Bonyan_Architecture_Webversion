import { describe, expect, it } from 'vitest';
import { dashboardRouteFor } from './dashboard-route';
import type { AuthUser } from '@/types';

const user = (overrides: Partial<AuthUser>): AuthUser => ({
  id: '1', name: 'Test', email: 'test@example.test', role: 'client', ...overrides,
});

describe('dashboardRouteFor', () => {
  it('maps each configured role to its own workspace', () => {
    expect(dashboardRouteFor(user({ role: 'client' }))).toBe('/client/dashboard');
    expect(dashboardRouteFor(user({ role: 'office' }))).toBe('/office/dashboard');
    expect(dashboardRouteFor(user({ role: 'admin' }))).toBe('/admin/dashboard');
    expect(dashboardRouteFor(user({ role: 'engineer', engineer_workspace: 'office' }))).toBe('/engineer/office/dashboard');
    expect(dashboardRouteFor(user({ role: 'engineer', engineer_workspace: 'independent' }))).toBe('/engineer/independent/dashboard');
  });

  it('fails safely for missing or unresolved workspace data', () => {
    expect(dashboardRouteFor(undefined)).toBeNull();
    expect(dashboardRouteFor(user({ role: 'engineer', engineer_workspace: 'unresolved' }))).toBeNull();
    expect(dashboardRouteFor({ ...user({}), role: 'invalid' as AuthUser['role'] })).toBeNull();
  });
});
