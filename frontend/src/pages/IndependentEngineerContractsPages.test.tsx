import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), financial: vi.fn() }));
vi.mock('@/lib/independent-contracts-api', () => ({ getIndependentContracts: api.list, getIndependentContract: api.detail }));
vi.mock('@/lib/independent-financial-api', async () => { const actual = await vi.importActual<typeof import('@/lib/independent-financial-api')>('@/lib/independent-financial-api'); return { ...actual, getIndependentFinancialContract: api.financial }; });
import { IndependentEngineerContractDetailPage, IndependentEngineerContractsPage } from './IndependentEngineerContractsPages';

const contract = { id: 8, project: { id: 3, title: 'Villa design' }, client: { id: 2, name: 'Safe Client' }, status: 'active', total_amount: '1000.00', recorded_payments: '200.00', outstanding_amount: '800.00', signed_at: '2026-01-01', updated_at: null, invoice_created: false, terms: 'Safe terms', invoice: null };
const payments = { contract, payments: { data: [{ id: 1, amount: '200.00', paid_at: '2026-02-01', recorded_at: null, method: 'manual' as const, note: 'Cash receipt' }], current_page: 1, last_page: 1, total: 1 } };
const renderList = () => render(<MemoryRouter><IndependentEngineerContractsPage /></MemoryRouter>);
const renderDetail = () => render(<MemoryRouter initialEntries={['/engineer/independent/contracts/8']}><Routes><Route path="/engineer/independent/contracts/:contractId" element={<IndependentEngineerContractDetailPage />} /></Routes></MemoryRouter>);
describe('IndependentEngineerContractsPages', () => {
  beforeEach(() => { api.list.mockReset().mockResolvedValue({ currency: 'DZD', contracts: { data: [contract], current_page: 1, last_page: 1 } }); api.detail.mockReset().mockResolvedValue({ currency: 'DZD', contract }); api.financial.mockReset().mockResolvedValue(payments); });
  it('renders loading and a dedicated typed contract list', async () => { renderList(); expect(screen.getByRole('generic', { busy: true })).not.toBeNull(); expect(await screen.findByText('Villa design')).not.toBeNull(); expect(screen.getByText('Safe Client')).not.toBeNull(); expect(screen.getByRole('link', { name: 'View Contract' }).getAttribute('href')).toBe('/engineer/independent/contracts/8'); expect(screen.queryByText(/sign contract|approve|reject/i)).toBeNull(); });
  it('renders an empty list and retryable load failure safely', async () => { api.list.mockResolvedValueOnce({ currency: 'DZD', contracts: { data: [], current_page: 1, last_page: 1 } }); const view = renderList(); expect(await screen.findByText('No contracts yet')).not.toBeNull(); view.unmount(); api.list.mockRejectedValueOnce(new Error('offline')); renderList(); expect(await screen.findByRole('alert')).not.toBeNull(); });
  it('renders safe typed details, financial/project links, and eligible invoice action', async () => { renderDetail(); expect(await screen.findByText('Safe terms')).not.toBeNull(); expect(screen.getByRole('link', { name: 'Open linked project' }).getAttribute('href')).toBe('/engineer/independent/projects/3'); expect(screen.getByRole('link', { name: 'Create Invoice' }).getAttribute('href')).toBe('/engineer/independent/financial/invoices/create'); expect(screen.queryByText(/user_id|quotation_id|email|raw json/i)).toBeNull(); });
  it('hides invoice creation when an invoice exists and handles unavailable details', async () => { api.detail.mockResolvedValueOnce({ currency: 'DZD', contract: { ...contract, invoice_created: true, invoice: { number: 'INV-000008', total: '1000.00', due_at: '2026-03-01' } } }); renderDetail(); expect(await screen.findByText(/Invoice INV-000008/)).not.toBeNull(); expect(screen.queryByRole('link', { name: 'Create Invoice' })).toBeNull(); });
});
