import { independentApi, independentMutation } from './independent-engineer-api';
import { formatOfficeMoney } from './office-financial-api';

export type Paginated<T> = { data: T[]; current_page: number; last_page: number; total: number };
export type IndependentFinancialContract = {
  id: number;
  project: { id: number; title: string } | null;
  client: { id: number; name: string } | null;
  contract_status: string;
  total_amount: string;
  recorded_payments: string;
  outstanding_amount: string;
  invoice_created: boolean;
  updated_at: string | null;
};
export type IndependentFinancialResponse = {
  summary: { contracted_value: string; recorded_payments: string; outstanding_amount: string; active_contracts_count: number; completed_contracts_count: number };
  currency: 'DZD';
  contracts: Paginated<IndependentFinancialContract>;
};
export type IndependentFinancialDetail = { contract: IndependentFinancialContract; payments: Paginated<{ id: number; amount: string; paid_at: string | null; recorded_at: string | null; method: 'manual'; note: string | null }> };

export const getIndependentFinancial = (params: { page?: number; status?: string; search?: string; per_page?: number } = {}) => {
  const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== undefined && value !== '') as [string, string][]);
  return independentApi<IndependentFinancialResponse>(`/financial${query.size ? `?${query}` : ''}`);
};
export const getIndependentFinancialContract = (id: number) => independentApi<IndependentFinancialDetail>(`/financial/contracts/${id}`);
export type IndependentInvoiceInput = { contract_id: number; subtotal: string; tax?: string; due_at: string };
export type IndependentInvoice = { id: number; number: string; subtotal: string; tax: string; total: string; issued_at: string | null; due_at: string | null };
export const createIndependentInvoice = (input: IndependentInvoiceInput) => independentMutation<{ invoice: IndependentInvoice }>('/financial/invoices', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(input) });
export type IndependentInvoiceDetail = {
  currency: 'DZD';
  invoice: IndependentInvoice & {
    paid_amount: string;
    outstanding_amount: string;
    contract: { id: number; status: string };
    project: { id: number; title: string } | null;
    client: { name: string } | null;
  };
  payments: Paginated<{ id: number; amount: string; paid_at: string | null; recorded_at: string | null; method: 'manual'; note: string | null }>;
};
export const getIndependentInvoice = (id: number) => independentApi<IndependentInvoiceDetail>(`/financial/invoices/${id}`);
export const formatIndependentMoney = formatOfficeMoney;
