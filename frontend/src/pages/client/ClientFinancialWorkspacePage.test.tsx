import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientFinancialWorkspacePage } from './ClientFinancialWorkspacePage';

const api = vi.hoisted(() => vi.fn());
vi.mock('@/lib/client-api', () => ({ clientApi: api }));

const payload = {
  summary: { total_contract_value: '1500.00', recorded_payments: '500.00', remaining_amount: '1000.00', active_commitments: 1 },
  projects: { data: [{ id: 4, reference: 'CTR-4', status: 'active', project: { id: 8, title: 'Villa structure' }, professional: { name: 'Atlas Engineering', type: 'office' }, total_amount: '1500.00', recorded_amount: '500.00', remaining_amount: '1000.00', financial_status: 'recorded_payment', updated_at: '2026-09-10T00:00:00Z' }] },
  recent_activity: [{ id: 9, reference: 'PAY-9', amount: '500.00', status: 'paid', paid_at: '2026-09-10T00:00:00Z', project: { id: 8, title: 'Villa structure' } }],
};

describe('Client financial workspace', () => {
  beforeEach(() => api.mockReset()); afterEach(cleanup);
  it('renders the manual-payment overview without unsupported invoice-detail navigation', async () => {
    api.mockResolvedValue(payload);
    render(<MemoryRouter><ClientFinancialWorkspacePage /></MemoryRouter>);
    expect(await screen.findByRole('heading', { name: 'Financial' })).toBeTruthy();
    expect(screen.getAllByText('Recorded payments').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Remaining amount').length).toBeGreaterThan(0);
    expect(screen.getByText('Recorded payment · Villa structure')).toBeTruthy();
    expect(api).toHaveBeenCalledWith('/financial');
    expect(screen.queryByRole('link', { name: /invoice/i })).toBeNull();
    expect(screen.getByRole('link', { name: 'View Contract' }).getAttribute('href')).toBe('/client/contracts/4');
  });
});
