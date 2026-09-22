export type IndependentProjectStatus =
  'draft' | 'pending' | 'active' | 'on_hold' | 'completed' | 'cancelled';
export type IndependentProjectClient = { id: number; name: string };
export type IndependentProjectCategory = { id: number; name: string };
export type IndependentProjectListItem = {
  id: number;
  title: string;
  status: IndependentProjectStatus;
  progress: number;
  starts_at: string | null;
  ends_at: string | null;
  updated_at: string | null;
  client: IndependentProjectClient | null;
  category: IndependentProjectCategory | null;
};
export type IndependentProjectDetail = IndependentProjectListItem & {
  description: string | null;
  allowed_transitions: IndependentProjectStatus[];
  request: { id: number; title: string } | null;
  proposal: {
    id: number;
    status: 'accepted';
    amount: string;
    timeline_days: number;
    valid_until: string | null;
  } | null;
  contract: { id: number; status: string; total_amount: string } | null;
};
export type IndependentProjectActivity = {
  id: number;
  type: string;
  occurred_at: string | null;
  actor: { name: string } | null;
  note: string | null;
  metadata: {
    from_status?: string;
    to_status?: string;
    previous?: number;
    progress?: number;
  };
};
export type Pagination<T> = {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
};
export type IndependentProjectsListResponse = {
  currency: string;
  projects: Pagination<IndependentProjectListItem>;
};
export type IndependentProjectDetailResponse = {
  currency: string;
  project: IndependentProjectDetail;
  recent_activity: IndependentProjectActivity[];
};
export type IndependentProjectProgressInput = {
  progress: number;
  note?: string | null;
};
export type IndependentProjectsParams = {
  page?: number;
  search?: string;
  status?: IndependentProjectStatus;
};
