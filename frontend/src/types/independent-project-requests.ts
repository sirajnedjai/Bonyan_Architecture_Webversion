export type IndependentRequestState =
  'available' | 'receiving_proposals' | 'awarded';
export type IndependentProposalStatus =
  'draft' | 'submitted' | 'accepted' | 'rejected' | 'expired' | 'withdrawn';

export interface IndependentProjectRequestSummary {
  id: number;
  title: string;
  description: string | null;
  category: { id: number; name: string } | null;
  client: { name: string } | null;
  budget: string | null;
  target_execution_date: string | null;
  created_at: string | null;
  request_state: IndependentRequestState;
  your_proposal: IndependentProposalSummary | null;
}

export interface IndependentProposalSummary {
  id: number;
  status: IndependentProposalStatus;
  can_edit: boolean;
}

export interface IndependentProposal extends IndependentProposalSummary {
  amount: string;
  timeline_days: number;
  summary: string | null;
  methodology: string | null;
  valid_until: string;
  created_at: string | null;
  updated_at: string | null;
  request: {
    id: number;
    title: string;
    request_state: IndependentRequestState;
  } | null;
  project: { id: number; title: string } | null;
}

export interface Pagination<T> {
  data: T[];
  current_page: number;
  last_page: number;
  per_page: number;
  total: number;
}

export interface IndependentRequestListResponse {
  currency: string;
  can_submit_proposal: boolean;
  requests: Pagination<IndependentProjectRequestSummary>;
}

export interface IndependentRequestDetailResponse {
  currency: string;
  request: IndependentProjectRequestSummary;
  your_proposal: IndependentProposalSummary | null;
  can_submit_proposal: boolean;
}

export interface IndependentProposalListResponse {
  currency: string;
  proposals: Pagination<IndependentProposal>;
}

export interface IndependentProposalDetailResponse {
  currency: string;
  proposal: IndependentProposal;
}

export interface IndependentProjectRequestParams {
  page?: number;
  search?: string;
  category_id?: number;
}

export interface IndependentProposalInput {
  project_request_id: number;
  amount: string;
  timeline_days: number;
  valid_until: string;
  summary?: string | null;
  methodology?: string | null;
  submit: boolean;
}
