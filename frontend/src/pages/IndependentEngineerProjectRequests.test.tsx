import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { IndependentCollection } from './IndependentEngineerPages';

const response = (body: unknown) => new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
const envelope = (page: number) => ({
  currency: 'DZD',
  requests: {
    data: [{ id: page, title: page === 1 ? 'Villa structural design' : 'School extension', request_state: 'receiving_proposals', category: { id: 2, name: 'Structural Engineering' }, client: { name: 'Safe Client' }, budget: '250000.00', your_proposal: { id: 8, status: 'submitted', can_edit: true } }],
    current_page: page,
    last_page: 2,
    per_page: 20,
    total: 21,
  },
});

describe('Independent Project Requests compatibility', () => {
  beforeEach(() => vi.restoreAllMocks());

  it('uses the safe paginated request envelope, available terminology, and page navigation', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response(envelope(1))).mockResolvedValueOnce(response(envelope(2)));
    render(<MemoryRouter><IndependentCollection kind="requests" title="Project Requests" /></MemoryRouter>);

    expect((await screen.findAllByText('Available Project Requests')).length).toBeGreaterThan(0);
    expect(screen.getByText('Villa structural design')).not.toBeNull();
    expect(screen.getByText('receiving_proposals')).not.toBeNull();
    expect(screen.queryByText('No available project requests.')).toBeNull();
    expect(screen.queryByPlaceholderText(/search projects/i)).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/engineer/independent/requests?page=2'))).toBe(true));
    expect(await screen.findByText('School extension')).not.toBeNull();
  });

  it('uses the truthful available-request empty state', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(response({ currency: 'DZD', requests: { data: [], current_page: 1, last_page: 1, per_page: 20, total: 0 } }));
    render(<MemoryRouter><IndependentCollection kind="requests" title="Project Requests" /></MemoryRouter>);

    expect(await screen.findByText('No available project requests.')).not.toBeNull();
    expect(screen.queryByText('No project requests yet.')).toBeNull();
  });
});
