import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ClientProposalsWorkspacePage, ClientProposalDetailPage } from './ClientProposalsWorkspacePage';

const mocks = vi.hoisted(() => ({ api: vi.fn(), mutation: vi.fn() }));
vi.mock('@/lib/client-api', () => ({
  ClientApiError: class ClientApiError extends Error { constructor(message: string, public status?: number) { super(message); } },
  clientApi: mocks.api,
  clientMutation: mocks.mutation,
}));

const proposal = (overrides = {}) => ({
  id: 14,
  status: 'submitted',
  amount: '250000.00',
  timeline_days: 45,
  summary: 'Complete structural design proposal.',
  methodology: 'Site review followed by staged delivery.',
  valid_until: '2026-10-10',
  submitted_at: '2026-09-10T00:00:00Z',
  created_at: '2026-09-09T00:00:00Z',
  updated_at: '2026-09-10T00:00:00Z',
  provider: { name: 'Atlas Engineering', type: 'office' },
  request: { id: 8, title: 'Villa Structural Design', category: 'Structural', project_id: null },
  can_accept: true,
  ...overrides,
});

const list = (items = [proposal()]) => ({ proposals: { data: items, current_page: 1, last_page: 1 } });
const detail = (item = proposal()) => ({ proposal: item });

describe('Client proposals workspace', () => {
  afterEach(cleanup);
  beforeEach(() => { mocks.api.mockReset(); mocks.mutation.mockReset(); });

  it('renders loading, proposal cards, provider identity, and a real detail link', async () => {
    mocks.api.mockResolvedValue(list());
    render(<MemoryRouter><ClientProposalsWorkspacePage /></MemoryRouter>);
    expect(screen.getByLabelText('Loading proposals')).toBeTruthy();
    expect(await screen.findByText('Atlas Engineering')).toBeTruthy();
    expect(screen.getByText('Engineering Office')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View Proposal' }).getAttribute('href')).toBe('/client/proposals/14');
  });

  it('renders truthful empty and retryable error states', async () => {
    mocks.api.mockResolvedValueOnce(list([]));
    const { unmount } = render(<MemoryRouter><ClientProposalsWorkspacePage /></MemoryRouter>);
    expect(await screen.findByText('No proposals received yet')).toBeTruthy();
    unmount();
    mocks.api.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce(list());
    render(<MemoryRouter><ClientProposalsWorkspacePage /></MemoryRouter>);
    await waitFor(() => expect(screen.getByRole('alert')).toBeTruthy());
    fireEvent.click(screen.getByRole('button', { name: 'Retry' }));
    expect(await screen.findByText('Atlas Engineering')).toBeTruthy();
  });

  it('renders proposal detail and only offers acceptance when the API marks it eligible', async () => {
    mocks.api.mockResolvedValue(detail());
    render(<MemoryRouter initialEntries={['/client/proposals/14']}><Routes><Route path="/client/proposals/:proposalId" element={<ClientProposalDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByText('Proposal from Atlas Engineering')).toBeTruthy();
    expect(screen.getByText('Complete structural design proposal.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Accept Proposal' })).toBeTruthy();

  });

  it('does not offer an enabled acceptance action for an ineligible proposal', async () => {
    mocks.api.mockResolvedValue(detail(proposal({ status: 'rejected', can_accept: false })));
    render(<MemoryRouter initialEntries={['/client/proposals/14']}><Routes><Route path="/client/proposals/:proposalId" element={<ClientProposalDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByText('This proposal is not currently eligible for acceptance.')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Accept Proposal' })).toBeNull();
  });

  it('confirms once, accepts once, refreshes detail, and shows safe result links', async () => {
    let accepted = false;
    mocks.api.mockImplementation(() => Promise.resolve(detail(accepted ? proposal({ status: 'accepted', can_accept: false, request: { id: 8, title: 'Villa Structural Design', category: 'Structural', project_id: 91 } }) : proposal())));
    mocks.mutation.mockImplementation(() => { accepted = true; return Promise.resolve({ message: 'Proposal accepted.', contract: { id: 42, project: { id: 91, title: 'Villa Structural Design' } } }); });
    render(<MemoryRouter initialEntries={['/client/proposals/14']}><Routes><Route path="/client/proposals/:proposalId" element={<ClientProposalDetailPage />} /></Routes></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Accept Proposal' }));
    expect(screen.getByRole('dialog', { name: /accept this proposal/i })).toBeTruthy();
    const confirm = screen.getAllByRole('button', { name: 'Accept Proposal' }).at(-1)!;
    fireEvent.click(confirm);
    fireEvent.click(confirm);
    await waitFor(() => expect(mocks.mutation).toHaveBeenCalledTimes(1));
    expect(mocks.mutation).toHaveBeenCalledWith('/proposals/14/accept', { method: 'POST' });
    expect(await screen.findByText('Proposal accepted')).toBeTruthy();
    expect(screen.getByRole('link', { name: 'View Project' }).getAttribute('href')).toBe('/client/projects/91');
    expect(screen.getByRole('link', { name: 'View Contract' }).getAttribute('href')).toBe('/client/contracts/42');
    expect(mocks.api.mock.calls.length).toBeGreaterThanOrEqual(2);
  });

  it('maps conflicts and inaccessible detail responses without raw errors', async () => {
    mocks.api.mockResolvedValue(detail());
    mocks.mutation.mockRejectedValue({ status: 409 });
    render(<MemoryRouter initialEntries={['/client/proposals/14']}><Routes><Route path="/client/proposals/:proposalId" element={<ClientProposalDetailPage />} /></Routes></MemoryRouter>);
    fireEvent.click(await screen.findByRole('button', { name: 'Accept Proposal' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Accept Proposal' }).at(-1)!);
    expect(await screen.findByText('This request has already been awarded to another proposal.')).toBeTruthy();

    mocks.api.mockRejectedValue(new Error('forbidden database trace'));
    render(<MemoryRouter initialEntries={['/client/proposals/99']}><Routes><Route path="/client/proposals/:proposalId" element={<ClientProposalDetailPage />} /></Routes></MemoryRouter>);
    expect(await screen.findByText('We could not load this proposal. Please try again.')).toBeTruthy();
    expect(screen.queryByText(/database trace/i)).toBeNull();
  });
});
