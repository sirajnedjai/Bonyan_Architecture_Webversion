import { independentApi } from './independent-engineer-api';
import type { IndependentClientDetailResponse, IndependentClientsResponse } from '@/types/independent-clients';

type ListParams = { page?: number; search?: string };
type DetailParams = { page?: number };

const query = (params: ListParams | DetailParams = {}) => {
  const value = new URLSearchParams();
  if (params.page && params.page > 1) value.set('page', String(params.page));
  if ('search' in params && params.search?.trim()) value.set('search', params.search.trim());
  return value.size ? `?${value}` : '';
};

export const getIndependentClients = (params: ListParams = {}) =>
  independentApi<IndependentClientsResponse>(`/clients${query(params)}`);

export const getIndependentClient = (id: number, params: DetailParams = {}) =>
  independentApi<IndependentClientDetailResponse>(`/clients/${id}${query(params)}`);
