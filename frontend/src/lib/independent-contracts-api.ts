import { independentApi } from './independent-engineer-api';

export type IndependentContract = { id: number; project: { id: number; title: string } | null; client: { id: number; name: string } | null; status: string; total_amount: string; recorded_payments: string; outstanding_amount: string; signed_at: string | null; updated_at: string | null; invoice_created: boolean; terms?: string | null; invoice?: { number: string; total: string; due_at: string | null } | null };
type Paginated<T> = { data: T[]; current_page: number; last_page: number };
export const getIndependentContracts = () => independentApi<{ currency: 'DZD'; contracts: Paginated<IndependentContract> }>('/contracts');
export const getIndependentContract = (id: string) => independentApi<{ currency: 'DZD'; contract: IndependentContract }>(`/contracts/${id}`);
