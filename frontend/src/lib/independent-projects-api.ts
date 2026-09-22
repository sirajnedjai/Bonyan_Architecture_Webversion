import {
  independentApi,
  independentMutation,
} from './independent-engineer-api';
import type {
  IndependentProjectDetailResponse,
  IndependentProjectProgressInput,
  IndependentProjectsListResponse,
  IndependentProjectsParams,
  IndependentProjectStatus,
} from '@/types/independent-projects';

const suffix = (params: IndependentProjectsParams = {}) => {
  const query = new URLSearchParams();
  if (params.page && params.page > 1) query.set('page', String(params.page));
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.status) query.set('status', params.status);
  return query.size ? `?${query}` : '';
};
export const getIndependentProjects = (params?: IndependentProjectsParams) =>
  independentApi<IndependentProjectsListResponse>(`/projects${suffix(params)}`);
export const getIndependentProject = (id: number) =>
  independentApi<IndependentProjectDetailResponse>(`/projects/${id}`);
export const updateIndependentProjectStatus = (
  id: number,
  status: IndependentProjectStatus,
) =>
  independentMutation<IndependentProjectDetailResponse>(
    `/projects/${id}/status`,
    {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    },
  );
export const updateIndependentProjectProgress = (
  id: number,
  input: IndependentProjectProgressInput,
) =>
  independentMutation<IndependentProjectDetailResponse>(
    `/projects/${id}/progress`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
    },
  );
