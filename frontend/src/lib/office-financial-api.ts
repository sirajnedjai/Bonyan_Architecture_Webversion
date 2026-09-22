import { officeApi, officeMutation } from './office-api';

export type OfficeFinancialSummary = {
  contracted_value: string;
  recorded_payments: string;
  outstanding_amount: string;
  accepted_quotations: number;
};

export type OfficeFinancialContract = {
  contract_id: number;
  project_id: number | null;
  project_name: string | null;
  client: { id: number; name: string } | null;
  contract_value: string | null;
  recorded_payments: string;
  outstanding_amount: string;
  contract_status: string | null;
  project_status: string | null;
};

export type OfficePayment = {
  id: number;
  reference: string;
  amount: string;
  paid_at: string | null;
  payment_method: 'cash' | 'bank_transfer' | 'cheque' | 'other' | null;
  notes: string | null;
  status: string;
};

export type OfficeContractPaymentContext = {
  id: number;
  project: { id: number; name: string; status: string } | null;
  client: { id: number; name: string } | null;
  contract_status: string;
  contract_value: string;
  recorded_payments: string;
  outstanding_amount: string;
};

export type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number };

export type OfficeFinancialResponse = {
  summary: OfficeFinancialSummary;
  currency: string | null;
  contracts: Paginated<OfficeFinancialContract>;
};

export type OfficePaymentHistoryResponse = {
  office: { name: string };
  contract: OfficeContractPaymentContext;
  payments: Paginated<OfficePayment>;
};

export type CreateManualPaymentInput = {
  amount: string;
  paid_at: string;
  payment_method: 'cash' | 'bank_transfer' | 'cheque' | 'other';
  notes?: string;
};

export const OFFICE_FINANCIAL_FALLBACK_CURRENCY = 'DZD';

export const formatOfficeMoney = (value: string | number | null | undefined, currency?: string | null) => {
  const raw = String(value ?? '0').trim();
  const negative = raw.startsWith('-');
  const [wholeRaw = '0', fractionRaw = ''] = raw.replace(/^-/, '').split('.');
  const whole = (wholeRaw.replace(/\D/g, '') || '0').replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  const fraction = fractionRaw.replace(/\D/g, '').padEnd(2, '0').slice(0, 2);
  return `${negative ? '-' : ''}${whole}.${fraction} ${currency || OFFICE_FINANCIAL_FALLBACK_CURRENCY}`;
};

export const getOfficeFinancial = () => officeApi<OfficeFinancialResponse>('/financial');

export const getOfficeContractPayments = (contractId: number) =>
  officeApi<OfficePaymentHistoryResponse>(`/contracts/${contractId}/payments`);

export const recordOfficeContractPayment = (contractId: number, input: CreateManualPaymentInput) =>
  officeMutation<{ payment: OfficePayment; contract: OfficeContractPaymentContext }>(`/contracts/${contractId}/payments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
