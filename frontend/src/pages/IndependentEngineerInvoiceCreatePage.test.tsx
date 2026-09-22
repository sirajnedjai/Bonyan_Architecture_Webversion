import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { OfficeApiError } from '@/lib/office-api';

const api = vi.hoisted(() => ({ financial: vi.fn(), create: vi.fn() }));
vi.mock('@/lib/independent-financial-api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/independent-financial-api')>('@/lib/independent-financial-api');
  return { ...actual, getIndependentFinancial: api.financial, createIndependentInvoice: api.create };
});
import { IndependentEngineerInvoiceCreatePage } from './IndependentEngineerInvoiceCreatePage';
import { IndependentEngineerFinancialPage } from './IndependentEngineerFinancialPage';

const response = (contracts = [{ id: 7, project: { id: 3, title: 'Villa design' }, client: { id: 2, name: 'Safe Client' }, contract_status: 'active', total_amount: '1000.00', recorded_payments: '0.00', outstanding_amount: '1000.00', invoice_created: false, updated_at: null }]) => ({ summary: { contracted_value: '1000.00', recorded_payments: '0.00', outstanding_amount: '1000.00', active_contracts_count: 1, completed_contracts_count: 0 }, currency: 'DZD' as const, contracts: { data: contracts, current_page: 1, last_page: 1, total: contracts.length } });
const Destination = () => <p>Destination: {useLocation().pathname}</p>;
const renderPage = () => render(<MemoryRouter initialEntries={['/engineer/independent/financial/invoices/create']}><Routes><Route path="/engineer/independent/financial/invoices/create" element={<IndependentEngineerInvoiceCreatePage />} /><Route path="/engineer/independent/financial" element={<Destination />} /></Routes></MemoryRouter>);

describe('IndependentEngineerInvoiceCreatePage', () => {
  beforeEach(() => { api.financial.mockReset().mockResolvedValue(response()); api.create.mockReset().mockResolvedValue({ invoice: { id: 1 } }); });
  it('loads a dedicated safe contract selector', async () => { renderPage(); expect(await screen.findByLabelText('Contract')).not.toBeNull(); expect(await screen.findByRole('option', { name: /Villa design.*Safe Client.*1,000\.00 DZD/i })).not.toBeNull(); expect(screen.queryByText(/email|user id|storage/i)).toBeNull(); });
  it('shows loading, retry, and no eligible-contract states', async () => { let resolve!: (value: ReturnType<typeof response>) => void; api.financial.mockReturnValueOnce(new Promise((done) => { resolve = done; })); const view = renderPage(); expect(screen.getByRole('generic', { busy: true })).not.toBeNull(); resolve(response([])); expect(await screen.findByText('No eligible contracts')).not.toBeNull(); view.unmount(); api.financial.mockRejectedValueOnce(new Error('offline')); renderPage(); expect(await screen.findByRole('alert')).not.toBeNull(); });
  it('validates, locks duplicate submits, and returns to Financial on success', async () => { let resolve!: (value: { invoice: { id: number } }) => void; api.create.mockReturnValueOnce(new Promise((done) => { resolve = done; })); renderPage(); fireEvent.click(await screen.findByRole('button', { name: 'Create Invoice' })); expect(await screen.findByText('Select a contract.')).not.toBeNull(); fireEvent.change(screen.getByLabelText('Contract'), { target: { value: '7' } }); fireEvent.change(screen.getByLabelText('Subtotal (DZD)'), { target: { value: '500' } }); const button = screen.getByRole('button', { name: 'Create Invoice' }); fireEvent.click(button); fireEvent.click(button); expect(api.create).toHaveBeenCalledTimes(1); expect(api.create).toHaveBeenCalledWith(expect.objectContaining({ contract_id: 7, subtotal: '500' })); resolve({ invoice: { id: 1 } }); expect(await screen.findByText('Destination: /engineer/independent/financial')).not.toBeNull(); });
  it('shows a safe duplicate conflict rather than a database error', async () => { api.create.mockRejectedValueOnce(new OfficeApiError('SQLSTATE unique constraint', 409)); renderPage(); fireEvent.change(await screen.findByLabelText('Contract'), { target: { value: '7' } }); fireEvent.change(screen.getByLabelText('Subtotal (DZD)'), { target: { value: '500' } }); fireEvent.click(screen.getByRole('button', { name: 'Create Invoice' })); expect(await screen.findByText('An invoice already exists for this contract.')).not.toBeNull(); expect(screen.queryByText(/SQLSTATE/i)).toBeNull(); });
  it('adds the Financial page create-invoice action', async () => { render(<MemoryRouter><IndependentEngineerFinancialPage /></MemoryRouter>); expect((await screen.findByRole('link', { name: 'Create Invoice' })).getAttribute('href')).toBe('/engineer/independent/financial/invoices/create'); });
});
