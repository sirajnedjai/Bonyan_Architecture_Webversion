import { render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const auth = vi.hoisted(() => ({ user: { id: '1', name: 'Meriem', email: 'meriem@example.test', role: 'engineer' as const, engineer_workspace: 'independent' as const } }));
vi.mock('@/context/auth-context', () => ({ useAuth: () => auth }));

import { IndependentDashboard } from './IndependentEngineerPages';

const response = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
const dashboard = (canSubmitProposals = true, empty = false) => ({
  profile: { verification_status: canSubmitProposals ? 'approved' : 'not_submitted', can_submit_proposals: canSubmitProposals, availability: 'available' },
  metrics: { contracted_value: '1500.00', active_projects: 2, available_requests: 8, average_rating: 4.75, ratings_count: 12 },
  currency: 'EUR',
  projects: empty ? [] : [{ id: 1, title: 'Villa Design', status: 'active', progress: 40, ends_at: '2026-10-12T00:00:00Z', client: { name: 'Client One' } }],
  requests: empty ? [] : [{ id: 2, title: 'School Extension', category: { id: 1, name: 'Architecture' }, client: { name: 'Client Two' }, target_execution_date: '2026-11-01T00:00:00Z', budget: '1000.00', created_at: '2026-09-10T00:00:00Z' }],
  proposals: empty ? [] : [{ id: 3, status: 'submitted', amount: '250.00', timeline_days: 14, created_at: '2026-09-10T00:00:00Z', valid_until: '2026-10-10T00:00:00Z', request: { id: 2, title: 'School Extension' } }],
});
const Location = () => <output data-testid="location">{useLocation().pathname}</output>;
const renderDashboard = () => render(<MemoryRouter initialEntries={['/engineer/independent/dashboard']}><Routes><Route path="/engineer/independent/dashboard" element={<IndependentDashboard />} /><Route path="*" element={<Location />} /></Routes></MemoryRouter>);

describe('IndependentDashboard', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('uses the truthful dashboard contract and backend currency for a verified engineer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(dashboard()));
    renderDashboard();

    expect(await screen.findByText('Contracted Value')).not.toBeNull();
    expect(screen.getByText('1,500 EUR')).not.toBeNull();
    expect(screen.getByText('Available Requests')).not.toBeNull();
    expect(screen.getByText('12 ratings received')).not.toBeNull();
    expect(screen.getByText('Available Project Requests')).not.toBeNull();
    expect(screen.getByText('Recent Proposals')).not.toBeNull();
    expect(screen.queryByText('Total Earnings')).toBeNull();
    expect(screen.queryByText('Pending Requests')).toBeNull();
    expect(screen.queryByText('My Offers')).toBeNull();
    expect(screen.getByRole('link', { name: /browse project requests/i }).getAttribute('href')).toBe('/engineer/independent/requests');
    expect(screen.getByText('Verified')).not.toBeNull();
    expect(screen.getByText('Available')).not.toBeNull();
    expect(screen.getByText('Villa Design')).not.toBeNull();
    expect(screen.getByText(/Client One/)).not.toBeNull();
    expect(screen.getByRole('progressbar').getAttribute('aria-valuenow')).toBe('40');
    expect(screen.getByRole('link', { name: /view all active projects/i }).getAttribute('href')).toBe('/engineer/independent/projects');
    expect(screen.getByRole('link', { name: /view project/i }).getAttribute('href')).toBe('/engineer/independent/projects/1');
    expect(screen.getAllByText('School Extension')).toHaveLength(2);
    expect(screen.getByText('Architecture · Client Two')).not.toBeNull();
    expect(screen.getByText(/Budget 1,000 EUR/)).not.toBeNull();
    expect(screen.getByRole('link', { name: /view request/i }).getAttribute('href')).toBe('/engineer/independent/requests/2');
    expect(screen.getByRole('link', { name: /view all project requests/i }).getAttribute('href')).toBe('/engineer/independent/requests');
    expect(screen.getByText('Submitted')).not.toBeNull();
    expect(screen.getByText(/250 EUR/)).not.toBeNull();
    expect(screen.getByRole('link', { name: /view proposal/i }).getAttribute('href')).toBe('/engineer/independent/proposals/3');
    expect(screen.getByRole('link', { name: /view all proposals/i }).getAttribute('href')).toBe('/engineer/independent/proposals');
  });

  it('sends an engineer without proposal capability to the existing verification route', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(dashboard(false)));
    renderDashboard();

    expect((await screen.findByRole('link', { name: /complete verification/i })).getAttribute('href')).toBe('/engineer/independent/verification');
  });

  it('shows honest loading and safe error states', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch');
    fetchMock.mockImplementationOnce(() => new Promise(() => {}));
    const { unmount } = renderDashboard();
    expect(screen.getByLabelText('Loading dashboard')).not.toBeNull();
    unmount();

    fetchMock.mockResolvedValueOnce(response({ message: 'internal database detail' }, 500));
    renderDashboard();
    await waitFor(() => expect(screen.getByText('Unable to load your dashboard.')).not.toBeNull());
    expect(screen.queryByText('internal database detail')).toBeNull();
    expect(screen.getByRole('button', { name: 'Retry' })).not.toBeNull();
  });

  it('uses honest empty states without a proposal CTA for an unverified engineer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(dashboard(false, true)));
    renderDashboard();

    expect(await screen.findByText(/No active projects yet/)).not.toBeNull();
    expect(screen.getByText(/No available project requests/)).not.toBeNull();
    expect(screen.getByText('No proposals submitted yet.')).not.toBeNull();
    expect(screen.queryByText(/Browse available Project Requests to prepare your first proposal/)).toBeNull();
  });
});
