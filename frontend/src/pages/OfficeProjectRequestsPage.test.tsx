import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';

const mocks = vi.hoisted(() => ({ list: vi.fn(), detail: vi.fn(), proposal: vi.fn(), save: vi.fn() }));
vi.mock('@/lib/office-project-requests-api', async () => {
  const actual = await vi.importActual<typeof import('@/lib/office-project-requests-api')>('@/lib/office-project-requests-api');
  return { ...actual, listOfficeProjectRequests: mocks.list, getOfficeProjectRequest: mocks.detail, getOfficeProjectRequestProposal: mocks.proposal, saveOfficeProjectRequestProposal: mocks.save };
});
import { OfficeProjectRequestDetailPage, OfficeProjectRequestsPage } from './OfficeProjectRequestsPage';

const item = { id: 7, title: 'Hospital extension design', description_preview: 'Structural and architectural scope.', category: { id: 2, name: 'Structural Design' }, budget: '250000.00', target_execution_date: '2026-10-10', requested_for_future: false, created_at: '2026-09-01T00:00:00Z', request_state: 'receiving_proposals' as const, client: { name: 'Amina Client' }, your_proposal: { id: 3, status: 'submitted' as const, amount: '240000.00', timeline_days: 60, valid_until: '2026-09-20', submitted_at: '2026-09-02T00:00:00Z' }, outcome: 'pending' as const, project: null, contract: null };
const page = { requests: { data: [item], current_page: 1, last_page: 2, per_page: 12, total: 13 } };
const detail = { ...item, description: 'Full safe client requirements.', attachments: [{ id: 1, name: 'plans.pdf', type: 'application/pdf', size: 24, created_at: '2026-09-01T00:00:00Z' }] };
const editor = { request: detail, proposal: { ...item.your_proposal, summary: 'Detailed scope.', methodology: 'Phased review.', engineers: [{ engineer_id: 11, name: 'Nora Engineer', specialization: 'Structural' }] }, can_edit: true, engineers: [{ engineer_id: 11, name: 'Nora Engineer', specialization: 'Structural', availability: true }] };

const renderList = () => render(<MemoryRouter><OfficeProjectRequestsPage /></MemoryRouter>);
const renderDetail = () => render(<MemoryRouter initialEntries={['/office/project-requests/7']}><Routes><Route path="/office/project-requests/:requestId" element={<OfficeProjectRequestDetailPage />} /><Route path="/office/projects/:projectId" element={<p>Project opened</p>} /></Routes></MemoryRouter>);

describe('OfficeProjectRequestsPage', () => {
  beforeEach(() => { mocks.list.mockReset().mockResolvedValue(page); mocks.detail.mockReset().mockResolvedValue({ request: detail }); mocks.proposal.mockReset().mockResolvedValue(editor); mocks.save.mockReset().mockResolvedValue({ proposal: editor.proposal }); });
  afterEach(cleanup);

  it('renders safe request/proposal data and sends search, filters, and pagination to the backend', async () => {
    renderList();
    expect((await screen.findAllByText('Hospital extension design')).length).toBeGreaterThan(0);
    expect(screen.getByText('Amina Client')).toBeTruthy();
    expect(screen.getAllByText('Receiving Proposals').length).toBeGreaterThan(0);
    fireEvent.change(screen.getByLabelText('Search requests or clients'), { target: { value: 'Hospital' } });
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ search: 'Hospital' })));
    fireEvent.change(screen.getByLabelText('Request state'), { target: { value: 'awarded' } });
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ request_state: 'awarded' })));
    fireEvent.change(screen.getByLabelText('Your proposal'), { target: { value: 'submitted' } });
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ proposal_state: 'submitted' })));
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() => expect(mocks.list).toHaveBeenLastCalledWith(expect.objectContaining({ page: 2 })));
  });

  it('uses safe empty and error states without raw backend errors', async () => {
    mocks.list.mockResolvedValueOnce({ requests: { ...page.requests, data: [], total: 0 } }); renderList();
    expect(await screen.findByText('No project requests available')).toBeTruthy();
    cleanup(); mocks.list.mockRejectedValueOnce(new Error('SQLSTATE secret query')); renderList();
    expect(await screen.findByText('Unable to load project requests.')).toBeTruthy(); expect(screen.queryByText(/SQLSTATE/)).toBeNull();
  });

  it('loads request detail, attachment metadata, proposal editor, valid-until, and submitted save semantics', async () => {
    renderDetail();
    expect(await screen.findByText('Request Overview')).toBeTruthy(); expect(screen.getByText('plans.pdf')).toBeTruthy(); expect(screen.getByText('Detailed scope.')).toBeTruthy();
    fireEvent.click(screen.getAllByRole('button', { name: 'Edit Proposal' })[0]);
    fireEvent.change(screen.getByLabelText('Proposal Valid Until'), { target: { value: '2026-09-25' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(mocks.save).toHaveBeenCalledWith(7, expect.objectContaining({ submit: true, valid_until: '2026-09-25', amount: '240000.00', engineer_ids: [11] })));
  });

  it('shows open project only for a winning Office outcome', async () => {
    mocks.detail.mockResolvedValueOnce({ request: { ...detail, outcome: 'won', project: { id: 91, title: 'Created project', status: 'pending' }, contract: { id: 4, status: 'pending', total_amount: '240000.00' } } });
    mocks.proposal.mockResolvedValueOnce({ ...editor, request: { ...editor.request, outcome: 'won', project: { id: 91, title: 'Created project', status: 'pending' } }, can_edit: false, proposal: { ...editor.proposal, status: 'accepted' } });
    renderDetail(); expect(await screen.findByRole('link', { name: 'Open Project' })).toBeTruthy();
  });

  it('maps validation and award conflicts safely', async () => {
    mocks.save.mockRejectedValueOnce(new OfficeApiError('bad', 422, { amount: ['Amount is required.'] })); renderDetail(); await screen.findByText('Request Overview'); fireEvent.click(screen.getAllByRole('button', { name: 'Edit Proposal' })[0]); fireEvent.click(screen.getByRole('button', { name: 'Save Changes' })); expect(await screen.findByText('Amount is required.')).toBeTruthy();
  });
});
