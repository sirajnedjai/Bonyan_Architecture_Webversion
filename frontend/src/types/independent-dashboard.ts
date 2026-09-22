export interface IndependentDashboardProfile {
  verification_status: string;
  can_submit_proposals: boolean;
  availability: string | null;
}

export interface IndependentDashboardMetrics {
  contracted_value: string;
  active_projects: number;
  available_requests: number;
  average_rating: number;
  ratings_count: number;
}

export interface IndependentDashboardProject {
  id: number;
  title: string;
  status: string;
  progress: number | null;
  ends_at: string | null;
  client: { name: string } | null;
}

export interface IndependentDashboardRequest {
  id: number;
  title: string;
  category: { id: number; name: string } | null;
  client: { name: string } | null;
  target_execution_date: string | null;
  budget: string | null;
  created_at: string | null;
}

export interface IndependentDashboardProposal {
  id: number;
  status: 'draft' | 'submitted' | 'accepted' | 'rejected' | 'expired' | string;
  amount: string;
  timeline_days: number | null;
  created_at: string | null;
  valid_until: string | null;
  request: { id: number; title: string } | null;
}

export interface IndependentDashboardResponse {
  profile: IndependentDashboardProfile;
  metrics: IndependentDashboardMetrics;
  currency: string;
  projects: IndependentDashboardProject[];
  requests: IndependentDashboardRequest[];
  proposals: IndependentDashboardProposal[];
}
