import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';

const api = vi.hoisted(() => ({ get: vi.fn() }));
vi.mock('@/lib/independent-financial-api', async (importOriginal) => ({ ...(await importOriginal<typeof import('@/lib/independent-financial-api')>()), getIndependentInvoice: api.get }));
import { IndependentEngineerInvoiceDetailPage } from './IndependentEngineerInvoiceDetailPage';

const detail = { currency: 'DZD' as const, invoice: { id: 9, number: 'INV-000009', subtotal: '500.00', tax: '50.00', total: '550.00', issued_at: '2026-09-01', due_at: '2026-09-15', paid_amount: '200.00', outstanding_amount: '350.00', contract: { id: 7, status: 'active' }, project: { id: 4, title: 'Safe Project' }, client: { name: 'Safe Client' } }, payments: { data: [{ id: 3, amount: '200.00', paid_at: '2026-09-03', recorded_at: '2026-09-03', method: 'manual' as const, note: 'Cash receipt' }], current_page: 1, last_page: 1, total: 1 } };
const renderPage = (path = '/engineer/independent/financial/invoices/9') => render(<MemoryRouter initialEntries={[path]}><Routes><Route path="/engineer/independent/financial/invoices/:id" element={<IndependentEngineerInvoiceDetailPage />} /></Routes></MemoryRouter>);

describe('IndependentEngineerInvoiceDetailPage', () => {
  beforeEach(() => { api.get.mockReset().mockResolvedValue(detail); });

  it('renders a dedicated typed invoice detail route with safe related navigation', async () => {
    renderPage();
    expect(screen.getByRole('status', { name: 'Loading invoice' })).not.toBeNull();
    expect(await screen.findByRole('heading', { name: 'Invoice INV-000009' })).not.toBeNull();
    expect(screen.getByText('550.00 DZD')).not.toBeNull();
    expect(screen.getByText('Cash receipt')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Open contract' }).getAttribute('href')).toBe('/engineer/independent/contracts/7');
    expect(screen.getByRole('link', { name: 'Open project' }).getAttribute('href')).toBe('/engineer/independent/projects/4');
    expect(screen.queryByText(/user_id|engineer_profile_id|client@example|storage_path|raw json/i)).toBeNull();
  });

  it('renders a safe unavailable state for forbidden or missing invoices', async () => {
    api.get.mockRejectedValueOnce(new OfficeApiError('SQLSTATE details', 404));
    renderPage();
    expect(await screen.findByText('This invoice is unavailable.')).not.toBeNull();
    expect(screen.queryByText(/SQLSTATE/i)).toBeNull();
    expect(screen.getByRole('button', { name: 'Retry' })).not.toBeNull();
  });
});
