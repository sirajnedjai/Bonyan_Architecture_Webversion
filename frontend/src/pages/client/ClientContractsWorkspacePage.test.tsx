import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientContractDetailPage } from './ClientContractDetailPage';
import { ClientContractsWorkspacePage } from './ClientContractsWorkspacePage';

const mocks = vi.hoisted(() => ({ api: vi.fn() }));

vi.mock('@/lib/client-api', () => ({
  ClientApiError: class ClientApiError extends Error {
    constructor(message: string, public status?: number) {
      super(message);
    }
  },
  clientApi: mocks.api,
}));

const contract = (overrides = {}) => ({
  id: 6,
  reference: 'CTR-6',
  status: 'pending',
  project: { id: 4, title: 'Villa design' },
  professional: { name: 'Atlas Engineering', type: 'office' },
  total_amount: '1200.00',
  created_at: '2026-09-01T00:00:00Z',
  signed_at: null,
  starts_at: '2026-09-10T00:00:00Z',
  ends_at: '2026-10-10T00:00:00Z',
  updated_at: '2026-09-11T00:00:00Z',
  terms: 'Structural design deliverables.',
  project_description: 'Villa structural package.',
  ...overrides,
});

describe('Client contracts workspace', () => {
  beforeEach(() => mocks.api.mockReset());
  afterEach(cleanup);

  it('uses neutral pending status wording without unsupported Client actions', async () => {
    mocks.api.mockResolvedValue({
      contracts: { data: [contract()] },
      summary: { total: 1, awaiting_action: 1, active: 0, completed: 0, cancelled: 0 },
    });

    render(<MemoryRouter><ClientContractsWorkspacePage /></MemoryRouter>);

    expect(await screen.findByText('Pending finalization')).toBeTruthy();
    expect(screen.getAllByText('Pending').length).toBeGreaterThan(0);
    expect(screen.queryByText('Action required')).toBeNull();
    expect(screen.queryByRole('button', { name: /sign|approve|accept/i })).toBeNull();
    expect(screen.getByRole('link', { name: 'View Contract' }).getAttribute('href')).toBe('/client/contracts/6');
  });

  it('renders safe typed contract context with matching status', async () => {
    mocks.api.mockResolvedValue({ contract: contract() });

    render(
      <MemoryRouter initialEntries={['/client/contracts/6']}>
        <Routes><Route path="/client/contracts/:contractId" element={<ClientContractDetailPage />} /></Routes>
      </MemoryRouter>,
    );

    expect(await screen.findByRole('heading', { name: 'Villa design' })).toBeTruthy();
    expect(screen.getByText('Atlas Engineering')).toBeTruthy();
    expect(screen.getByText('Structural design deliverables.')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View Financial Overview' }).getAttribute('href')).toBe('/client/financial');
    expect(screen.queryByText(/action required|sign contract|approve contract/i)).toBeNull();
  });

});
