import { officeApi, officeMutation } from './office-api';

export type OfficeProjectStatus =
  'draft' | 'pending' | 'active' | 'on_hold' | 'completed' | 'cancelled';
export type Pagination<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};

export type OfficeProjectClient = {
  id: number;
  name: string | null;
  email?: string | null;
  phone?: string | null;
};
export type OfficeProjectCategory = { id: number; name: string };
export type OfficeProjectFinancial = {
  contract_value?: string;
  recorded_payments: string;
  outstanding_amount: string;
};
export type OfficeProjectContract = {
  id: number;
  status: string;
  total_amount: string | null;
  signed_at?: string | null;
  financial?: OfficeProjectFinancial;
};

export type OfficeProjectListItem = {
  id: number;
  title: string;
  status: OfficeProjectStatus;
  progress: number;
  starts_at: string | null;
  ends_at: string | null;
  updated_at: string | null;
  client: Pick<OfficeProjectClient, 'id' | 'name'> | null;
  category: OfficeProjectCategory | null;
  assigned_engineers_count: number;
  contract: Pick<
    OfficeProjectContract,
    'id' | 'status' | 'total_amount'
  > | null;
  financial: OfficeProjectFinancial | null;
};

export type OfficeProjectAssignment = {
  engineer_id: number;
  name: string;
  specialization: string | null;
  assignment_role: string | null;
  assigned_at: string | null;
  is_available: boolean;
};
export type OfficeProjectDocument = {
  id: number;
  name: string;
  category: string;
  uploaded_at: string | null;
};
export type OfficeProjectCalendarEvent = {
  id: number;
  title: string;
  type: string;
  starts_at: string | null;
  ends_at: string | null;
};

export type OfficeProjectDetail = Omit<
  OfficeProjectListItem,
  'client' | 'contract' | 'financial'
> & {
  description: string | null;
  created_at: string | null;
  allowed_transitions: OfficeProjectStatus[];
  client: OfficeProjectClient | null;
  project_request: {
    id: number;
    title: string;
    description: string | null;
    target_execution_date: string | null;
  } | null;
  accepted_quotation: {
    id: number;
    amount: string;
    timeline_days: number | null;
    summary: string | null;
    methodology: string | null;
    submitted_at: string | null;
    status: string;
  } | null;
  contract: OfficeProjectContract | null;
  assignments: OfficeProjectAssignment[];
  documents: { count: number; latest: OfficeProjectDocument[] };
  calendar: { count: number; upcoming: OfficeProjectCalendarEvent[] };
  work_summary: {
    tasks_total: number;
    tasks_completed: number;
    milestones_total: number;
    milestones_completed: number;
  };
};

export type OfficeProjectListParams = {
  page?: number;
  search?: string;
  status?: OfficeProjectStatus;
};

export const listOfficeProjects = (params: OfficeProjectListParams = {}) => {
  const query = new URLSearchParams();
  if (params.page && params.page > 1) query.set('page', String(params.page));
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.status) query.set('status', params.status);
  const suffix = query.size ? `?${query}` : '';
  return officeApi<{ currency: string; projects: Pagination<OfficeProjectListItem> }>(
    `/projects${suffix}`,
  );
};

export const getOfficeProject = (projectId: number) =>
  officeApi<{ currency: string; project: OfficeProjectDetail }>(`/projects/${projectId}`);

export const assignOfficeProjectEngineer = (
  projectId: number,
  engineerId: number,
  assignmentRole?: string,
) =>
  officeMutation<{ message: string }>(`/projects/${projectId}/engineers`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      engineer_id: engineerId,
      assignment_role: assignmentRole || undefined,
    }),
  });

export const unassignOfficeProjectEngineer = (
  projectId: number,
  engineerId: number,
) =>
  officeMutation<{ message: string }>(
    `/projects/${projectId}/engineers/${engineerId}`,
    { method: 'DELETE' },
  );

export const transitionOfficeProjectStatus = (
  projectId: number,
  status: OfficeProjectStatus,
) =>
  officeMutation<{
    message: string;
    project: { id: number; status: OfficeProjectStatus; progress: number };
  }>(`/projects/${projectId}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
