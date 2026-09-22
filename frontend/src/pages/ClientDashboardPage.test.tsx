import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { ClientDashboardPage } from './client/ClientDashboardPage';

describe('ClientDashboardPage', () => {
  afterEach(() => vi.restoreAllMocks());

  it('requests the Client dashboard API and never the Office dashboard API', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(JSON.stringify({
      client: { user: { name: 'Client Example', email: 'client@example.test' } },
      metrics: { total_projects: 0, active_projects: 0, pending_requests: 0, proposals_received: 0, active_contracts: 0, open_support_tickets: 0 },
      active_projects: [], requests: [], contracts_requiring_attention: [], recent_activity: [], upcoming: [],
    }), { status: 200, headers: { 'content-type': 'application/json' } }));

    render(<MemoryRouter><ClientDashboardPage /></MemoryRouter>);

    await waitFor(() => expect(fetchMock).toHaveBeenCalledWith('/api/client/dashboard', expect.objectContaining({ credentials: 'include' })));
    expect(fetchMock).not.toHaveBeenCalledWith('/api/office/dashboard', expect.anything());
    expect(screen.getByRole('heading', { name: 'Welcome back, Client' })).toBeTruthy();
    expect(screen.getByRole('link', { name: 'Back to home' }).getAttribute('href')).toBe('/home');
    expect(screen.getByRole('link', { name: /new project request/i }).getAttribute('href')).toBe('/client/project-requests/create');
    expect(screen.getByText('No active projects yet.')).toBeTruthy();
  });
});
