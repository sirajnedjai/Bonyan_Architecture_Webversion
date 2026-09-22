import { officeApi } from './office-api';
import type { OfficeProjectListItem, Pagination } from './office-projects-api';

export type OfficeClientFinancial = {
  contracted_value: string;
  recorded_payments: string;
  outstanding_amount: string;
};

export type OfficeClientSummary = {
  total_clients: number;
  active_clients: number;
  repeat_clients: number;
  clients_with_outstanding: number;
};

export type OfficeClientRelationshipSummary = {
  projects_count: number;
  active_projects_count: number;
  completed_projects_count: number;
  last_project_activity_at: string | null;
};

export type OfficeClientListItem = OfficeClientRelationshipSummary & {
  id: number;
  name: string | null;
  email: string | null;
  phone: string | null;
  company_name: string | null;
  location: string | null;
  financial: OfficeClientFinancial;
};

export type OfficeClientDetail = {
  currency: string;
  client: Pick<
    OfficeClientListItem,
    'id' | 'name' | 'email' | 'phone' | 'company_name' | 'location'
  >;
  summary: OfficeClientRelationshipSummary;
  financial: OfficeClientFinancial;
  projects: Pagination<OfficeProjectListItem>;
};

export type OfficeClientListParams = { page?: number; search?: string };

export const listOfficeClients = (params: OfficeClientListParams = {}) => {
  const query = new URLSearchParams();
  if (params.page && params.page > 1) query.set('page', String(params.page));
  if (params.search?.trim()) query.set('search', params.search.trim());
  const suffix = query.size ? `?${query}` : '';

  return officeApi<{
    currency: string;
    summary: OfficeClientSummary;
    clients: Pagination<OfficeClientListItem>;
  }>(`/clients${suffix}`);
};

export const getOfficeClient = (clientId: number, projectPage?: number) => {
  const suffix = projectPage && projectPage > 1 ? `?page=${projectPage}` : '';
  return officeApi<OfficeClientDetail>(`/clients/${clientId}${suffix}`);
};
