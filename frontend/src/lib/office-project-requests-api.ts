import { officeApi, officeMutation } from './office-api';
import type { Pagination } from './office-projects-api';
export type { Pagination } from './office-projects-api';

export type OfficeRequestState = 'available' | 'receiving_proposals' | 'awarded';
export type OfficeProposalStatus = 'draft' | 'submitted' | 'accepted' | 'rejected' | 'expired';
export type OfficeRequestOutcome = 'won' | 'lost' | 'pending' | 'none';

export type OfficeProposalSummary = {
  id: number;
  status: OfficeProposalStatus;
  amount: string;
  timeline_days: number | null;
  valid_until: string | null;
  submitted_at: string | null;
};
export type OfficeProjectRequestListItem = {
  id: number;
  title: string;
  description_preview: string | null;
  category: { id: number; name: string } | null;
  budget: string | null;
  target_execution_date: string | null;
  requested_for_future: boolean;
  created_at: string | null;
  request_state: OfficeRequestState;
  client: { name: string } | null;
  your_proposal: OfficeProposalSummary | null;
  outcome: OfficeRequestOutcome;
  project: { id: number; title: string; status: string } | null;
  contract: { id: number; status: string; total_amount: string } | null;
};
export type OfficeRequestAttachment = { id: number; name: string; type: string | null; size: number | null; created_at: string | null };
export type OfficeProjectRequestDetail = OfficeProjectRequestListItem & {
  description: string | null;
  attachments: OfficeRequestAttachment[];
};
export type OfficeProposalEngineer = { engineer_id: number; name: string; specialization: string | null; availability: boolean };
export type OfficeProposal = OfficeProposalSummary & {
  summary: string | null;
  methodology: string | null;
  engineers: Array<Pick<OfficeProposalEngineer, 'engineer_id' | 'name' | 'specialization'>>;
};
export type OfficeProposalEditorData = {
  currency: string;
  request: Pick<OfficeProjectRequestDetail, 'id' | 'title' | 'description' | 'budget' | 'target_execution_date' | 'request_state' | 'client' | 'outcome' | 'project' | 'contract'>;
  proposal: OfficeProposal | null;
  can_edit: boolean;
  engineers: OfficeProposalEngineer[];
};
export type OfficeProjectRequestListParams = {
  page?: number;
  search?: string;
  request_state?: OfficeRequestState;
  proposal_state?: 'none' | OfficeProposalStatus;
  category_id?: number;
};
export type OfficeProposalInput = {
  amount: string;
  timeline_days: string;
  summary: string;
  methodology: string;
  valid_until: string;
  engineer_ids: number[];
  submit: boolean;
};

const queryString = (params: OfficeProjectRequestListParams) => {
  const query = new URLSearchParams();
  if (params.page && params.page > 1) query.set('page', String(params.page));
  if (params.search?.trim()) query.set('search', params.search.trim());
  if (params.request_state) query.set('request_state', params.request_state);
  if (params.proposal_state) query.set('proposal_state', params.proposal_state);
  if (params.category_id) query.set('category_id', String(params.category_id));
  return query.size ? `?${query}` : '';
};

export const listOfficeProjectRequests = (params: OfficeProjectRequestListParams = {}) =>
  officeApi<{ currency: string; requests: Pagination<OfficeProjectRequestListItem> }>(`/requests${queryString(params)}`);
export const getOfficeProjectRequest = (id: number) =>
  officeApi<{ currency: string; request: OfficeProjectRequestDetail }>(`/requests/${id}`);
export const getOfficeProjectRequestProposal = (id: number) =>
  officeApi<OfficeProposalEditorData>(`/requests/${id}/proposal`);
export const saveOfficeProjectRequestProposal = (id: number, input: OfficeProposalInput) =>
  officeMutation<{ proposal: OfficeProposal }>(`/requests/${id}/proposal`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
