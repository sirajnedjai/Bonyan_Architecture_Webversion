import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientLayout } from '@/layouts/ClientLayout';
import { ClientSecurityPage } from './ClientSecurityPage';

const mocks = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/client-security-api', () => ({ getClientSecurity: mocks.get }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

const response = { sessions: [{ current: true, ip_address: '203.0.113.10', user_agent: 'Firefox on Linux', last_activity_at: '2026-09-10T10:00:00Z', session_id: 'raw-secret', payload: 'token-secret' }, { current: false, ip_address: '203.0.113.11', user_agent: 'Safari on iOS', last_activity_at: '2026-09-09T10:00:00Z' }] };

describe('Client security workspace', () => {
  beforeEach(() => mocks.get.mockReset()); afterEach(cleanup);

  it('renders a dedicated loading page with safe current-session metadata', async () => {
    mocks.get.mockResolvedValue(response);
    render(<MemoryRouter><ClientSecurityPage /></MemoryRouter>);
    expect(screen.getByLabelText('Loading account security')).toBeTruthy();
    expect(await screen.findByText('Account Security')).toBeTruthy();
    expect(screen.getAllByText('Firefox on Linux').length).toBeGreaterThan(0);
    expect(screen.getByText('Current session')).toBeTruthy();
    expect(screen.queryByText('raw-secret')).toBeNull();
    expect(screen.queryByText('token-secret')).toBeNull();
  });

  it('offers the established Profile password and email workflow', async () => {
    mocks.get.mockResolvedValue(response);
    render(<MemoryRouter><ClientSecurityPage /></MemoryRouter>);
    expect((await screen.findByRole('link', { name: 'Manage password and email' })).getAttribute('href')).toBe('/client/profile');
  });

  it('shows a safe retryable security error', async () => {
    mocks.get.mockRejectedValueOnce(new Error('session token leaked')).mockResolvedValueOnce(response);
    render(<MemoryRouter><ClientSecurityPage /></MemoryRouter>);
    expect(await screen.findByRole('alert')).toBeTruthy();
    expect(screen.queryByText(/session token leaked/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Account Security')).toBeTruthy();
  });

  it('exposes Security in Client navigation', () => {
    render(<MemoryRouter initialEntries={['/client/security']}><Routes><Route element={<ClientLayout />}><Route path="/client/security" element={<p>Security content</p>} /></Route></Routes></MemoryRouter>);
    expect(screen.getByRole('link', { name: 'Security' }).getAttribute('href')).toBe('/client/security');
  });
});
