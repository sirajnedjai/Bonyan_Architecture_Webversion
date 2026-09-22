import type { IndependentProjectListItem, Pagination } from './independent-projects';

export type IndependentClientListItem = {
  id: number;
  name: string | null;
  company_name: string | null;
  location: string | null;
  projects_count: number;
  active_projects_count: number;
  completed_projects_count: number;
  last_project_activity_at: string | null;
};

export type IndependentClientSummary = {
  projects_count: number;
  active_projects_count: number;
  completed_projects_count: number;
  last_project_activity_at: string | null;
};

export type IndependentClientsResponse = {
  clients: Pagination<IndependentClientListItem>;
};

export type IndependentClientDetailResponse = {
  client: Pick<IndependentClientListItem, 'id' | 'name' | 'company_name' | 'location'>;
  summary: IndependentClientSummary;
  projects: Pagination<IndependentProjectListItem>;
};
