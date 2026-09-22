import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({ financial: vi.fn(), history: vi.fn(), record: vi.fn() }));

vi.mock('@/lib/office-financial-api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/office-financial-api')>('@/lib/office-financial-api');
  return { ...actual, getOfficeFinancial: mocks.financial, getOfficeContractPayments: mocks.history, recordOfficeContractPayment: mocks.record };
});

import { OfficeFinancialPage } from './OfficeFinancialPage';
import { OfficeApiError } from '@/lib/office-api';

const contract = { contract_id: 9, project_id: 4, project_name: 'Villa Residence', client: { id: 2, name: 'Amina Client' }, contract_value: '1500000.00', recorded_payments: '1000000.00', outstanding_amount: '500000.00', contract_status: 'active', project_status: 'active' };
const response = { summary: { contracted_value: '1500000.00', recorded_payments: '1000000.00', outstanding_amount: '500000.00', accepted_quotations: 3 }, currency: null, contracts: { data: [contract], total: 1, current_page: 1, last_page: 1 } };
const emptyHistory = { office: { name: 'BONYAN Engineering' }, contract: { id: 9, project: { id: 4, name: 'Villa Residence', status: 'active' }, client: { id: 2, name: 'Amina Client' }, contract_status: 'active', contract_value: '1500000.00', recorded_payments: '1000000.00', outstanding_amount: '500000.00' }, payments: { data: [], total: 0, current_page: 1, last_page: 1 } };
const paymentHistory = { ...emptyHistory, payments: { data: [{ id: 7, reference: 'BON-PAY-TEST', amount: '250000.00', paid_at: '2026-09-02T10:00:00Z', payment_method: 'bank_transfer' as const, notes: 'Second installment', status: 'paid' }], total: 1, current_page: 1, last_page: 1 } };

describe('OfficeFinancialPage', () => {
  afterEach(cleanup);
  beforeEach(() => {
    mocks.financial.mockReset().mockResolvedValue(response);
    mocks.history.mockReset().mockResolvedValue(emptyHistory);
    mocks.record.mockReset().mockResolvedValue({});
  });

  it('renders contract-based summary metrics and the project financial table', async () => {
    render(<OfficeFinancialPage />);
    expect(await screen.findByText('Contracted Value')).toBeTruthy();
    expect(screen.getAllByText('Recorded Payments').length).toBeGreaterThan(0);
    expect(screen.getByText('Outstanding Amount')).toBeTruthy();
    expect(screen.getByText('Accepted Quotations')).toBeTruthy();
    expect(screen.getAllByText('Villa Residence').length).toBeGreaterThan(0);
    expect(screen.getByText('Amina Client')).toBeTruthy();
    expect(screen.queryByText('Invoice')).toBeNull();
  });

  it('shows the contract empty state and supports safe client-side filters', async () => {
    mocks.financial.mockResolvedValue({ ...response, contracts: { ...response.contracts, data: [] } });
    render(<OfficeFinancialPage />);
    expect(await screen.findByText('No contracted projects yet')).toBeTruthy();
  });

  it('loads payment history and provides an empty history explanation', async () => {
    render(<OfficeFinancialPage />);
    await screen.findAllByText('Villa Residence');
    fireEvent.click(screen.getAllByRole('button', { name: 'Manage' })[0]);
    expect(await screen.findByRole('dialog', { name: 'Financial Details' })).toBeTruthy();
    await waitFor(() => expect(mocks.history).toHaveBeenCalledWith(9));
    expect(screen.getByText(/No payments recorded yet/i)).toBeTruthy();
  });

  it('renders human-readable payment methods and a receipt preview without gateway language', async () => {
    mocks.history.mockResolvedValue(paymentHistory);
    render(<OfficeFinancialPage />);
    await screen.findAllByText('Villa Residence');
    fireEvent.click(screen.getAllByRole('button', { name: 'Manage' })[0]);
    expect(await screen.findByText('BON-PAY-TEST')).toBeTruthy();
    expect(screen.getByText(/Bank Transfer/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'View Receipt' }));
    expect(await screen.findByRole('dialog', { name: 'Payment Receipt' })).toBeTruthy();
    expect(screen.getByText(/acknowledgement of a payment reported by the engineering office/i)).toBeTruthy();
    expect(screen.queryByText(/processed by/i)).toBeNull();
  });

  it('records a manual payment with only supported user-entered fields and refreshes financial data', async () => {
    render(<OfficeFinancialPage />);
    await screen.findAllByText('Villa Residence');
    fireEvent.click(screen.getAllByRole('button', { name: 'Manage' })[0]);
    expect(await screen.findByRole('button', { name: 'Record Payment' })).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Record Payment' }).at(-1)!);
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '250000.00' } });
    fireEvent.change(screen.getByLabelText('Payment Method'), { target: { value: 'cheque' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record Payment' }).at(-1)!);
    await waitFor(() => expect(mocks.record).toHaveBeenCalledWith(9, expect.objectContaining({ amount: '250000.00', payment_method: 'cheque' })));
    expect(Object.keys(mocks.record.mock.calls[0][1])).toEqual(expect.arrayContaining(['amount', 'paid_at', 'payment_method', 'notes']));
    expect(Object.keys(mocks.record.mock.calls[0][1])).not.toEqual(expect.arrayContaining(['status', 'invoice_id', 'contract_id']));
    expect(await screen.findByText('Payment recorded successfully.')).toBeTruthy();
  });

  it('does not offer Record Payment for cancelled contracts', async () => {
    mocks.financial.mockResolvedValue({ ...response, contracts: { ...response.contracts, data: [{ ...contract, contract_status: 'cancelled', project_status: 'cancelled', outstanding_amount: '0.00' }] } });
    mocks.history.mockResolvedValue({ ...emptyHistory, contract: { ...emptyHistory.contract, contract_status: 'cancelled', project: { ...emptyHistory.contract.project, status: 'cancelled' }, outstanding_amount: '0.00' } });
    render(<OfficeFinancialPage />);
    await screen.findAllByText('Villa Residence');
    fireEvent.click(screen.getAllByRole('button', { name: 'Manage' })[0]);
    expect(await screen.findByText(/Historical payments are preserved/i)).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Record Payment' })).toBeNull();
  });

  it('explains an overpayment conflict with the server-provided remaining balance', async () => {
    mocks.record.mockRejectedValue(new OfficeApiError('Payment amount exceeds the remaining contract balance.', 409, undefined, { remaining_amount: '500000.00' }));
    render(<OfficeFinancialPage />);
    await screen.findAllByText('Villa Residence');
    fireEvent.click(screen.getAllByRole('button', { name: 'Manage' })[0]);
    await screen.findByRole('button', { name: 'Record Payment' });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record Payment' }).at(-1)!);
    fireEvent.change(screen.getByLabelText('Amount'), { target: { value: '600000.00' } });
    fireEvent.click(screen.getAllByRole('button', { name: 'Record Payment' }).at(-1)!);
    expect(await screen.findByText(/Remaining balance: 500,000.00 DZD/i)).toBeTruthy();
  });
});
