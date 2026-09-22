import {
  independentApi,
  independentMutation,
} from './independent-engineer-api';
import type {
  IndependentProjectRequestParams,
  IndependentProposalDetailResponse,
  IndependentProposalInput,
  IndependentProposalListResponse,
  IndependentRequestDetailResponse,
  IndependentRequestListResponse,
} from '@/types/independent-project-requests';

const query = (params: IndependentProjectRequestParams = {}) => {
  const values = new URLSearchParams();
  if (params.page && params.page > 1) values.set('page', String(params.page));
  if (params.search?.trim()) values.set('search', params.search.trim());
  if (params.category_id) values.set('category_id', String(params.category_id));
  const text = values.toString();
  return text ? `?${text}` : '';
};

export const getIndependentProjectRequests = (
  params?: IndependentProjectRequestParams,
) =>
  independentApi<IndependentRequestListResponse>(`/requests${query(params)}`);
export const getIndependentProjectRequest = (id: number) =>
  independentApi<IndependentRequestDetailResponse>(`/requests/${id}`);
export const getIndependentProposals = (
  params?: Pick<IndependentProjectRequestParams, 'page'>,
) =>
  independentApi<IndependentProposalListResponse>(`/proposals${query(params)}`);
export const getIndependentProposal = (id: number) =>
  independentApi<IndependentProposalDetailResponse>(`/proposals/${id}`);
export const saveIndependentProposal = (input: IndependentProposalInput) =>
  independentMutation<IndependentProposalDetailResponse>('/proposals', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
