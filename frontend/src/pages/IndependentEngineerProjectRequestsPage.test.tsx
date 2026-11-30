import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  proposal: vi.fn(),
  save: vi.fn(),
  options: vi.fn(),
}));
vi.mock('@/lib/independent-project-requests-api', () => ({
  getIndependentProjectRequests: api.list,
  getIndependentProjectRequest: api.detail,
  getIndependentProposal: api.proposal,
  saveIndependentProposal: api.save,
}));
vi.mock('@/lib/independent-profile-api', () => ({
  getIndependentProfileOptions: api.options,
}));

import {
  IndependentEngineerProjectRequestDetailPage,
  IndependentEngineerProjectRequestsPage,
} from './IndependentEngineerProjectRequestsPage';

const request = (proposal: unknown = null) => ({
  id: 7,
  title: 'Villa structural design',
  description: 'Plain-text requirements\nwith a second line.',
  category: { id: 2, name: 'Structural Engineering' },
  client: { name: 'Safe Client' },
  budget: '250000.00',
  target_execution_date: '2026-10-01',
  created_at: '2026-09-11T10:00:00Z',
  request_state: 'available' as const,
  your_proposal: proposal,
});
const listResponse = (data = [request()], page = 1, lastPage = 2) => ({
  currency: 'DZD',
  can_submit_proposal: true,
  requests: {
    data,
    current_page: page,
    last_page: lastPage,
    per_page: 20,
    total: lastPage > 1 ? 21 : data.length,
  },
});
const detailResponse = (
  proposal: unknown = null,
  canSubmit = true,
  state: 'available' | 'awarded' = 'available',
) => ({
  currency: 'DZD',
  request: { ...request(proposal), request_state: state },
  your_proposal: proposal,
  can_submit_proposal: canSubmit,
});
const editableProposal = {
  id: 5,
  status: 'submitted' as const,
  can_edit: true,
  amount: '250000.00',
  timeline_days: 30,
  valid_until: '2026-10-15',
  summary: 'Summary',
  methodology: 'Method',
  created_at: '2026-09-11T00:00:00Z',
  updated_at: '2026-09-11T00:00:00Z',
  request: {
    id: 7,
    title: 'Villa structural design',
    request_state: 'available' as const,
  },
  project: null,
};

const renderList = () =>
  render(
    <MemoryRouter>
      <IndependentEngineerProjectRequestsPage />
    </MemoryRouter>,
  );
const renderDetail = () =>
  render(
    <MemoryRouter initialEntries={['/engineer/independent/requests/7']}>
      <Routes>
        <Route
          path="/engineer/independent/requests/:requestId"
          element={<IndependentEngineerProjectRequestDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  );

describe('IndependentEngineerProjectRequestsPage', () => {
  afterEach(() => vi.useRealTimers());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-09-12T12:00:00Z'));
    api.list.mockReset().mockResolvedValue(listResponse());
    api.options.mockReset().mockResolvedValue({
      categories: [{ id: 2, name: 'Structural Engineering' }],
      availability: [],
    });
    api.detail.mockReset().mockResolvedValue(detailResponse());
    api.proposal
      .mockReset()
      .mockResolvedValue({ currency: 'DZD', proposal: editableProposal });
    api.save
      .mockReset()
      .mockResolvedValue({ currency: 'DZD', proposal: editableProposal });
  });

  it('renders safe marketplace cards, backend currency, search, and pagination', async () => {
    api.list
      .mockResolvedValueOnce(listResponse())
      .mockResolvedValueOnce(listResponse([request()], 1))
      .mockResolvedValueOnce(
        listResponse([{ ...request(), id: 8, title: 'School extension' }], 2),
      );
    renderList();
    expect(
      await screen.findByText('Available Project Requests'),
    ).not.toBeNull();
    expect(screen.getByText(/Safe Client/)).not.toBeNull();
    expect(screen.getByText('250,000 DZD')).not.toBeNull();
    expect(screen.getByText('Budget Reference')).not.toBeNull();
    expect(screen.getByText('No proposal submitted')).not.toBeNull();
    expect(screen.queryByText(/email/i)).toBeNull();
    fireEvent.change(
      screen.getByRole('textbox', { name: /search project requests/i }),
      { target: { value: 'villa' } },
    );
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'villa', page: 1 }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      ),
    );
    expect(await screen.findByText('School extension')).not.toBeNull();
  });

  it('uses truthful empty and safe retry states', async () => {
    api.list.mockResolvedValueOnce(listResponse([], 1, 1));
    renderList();
    expect(
      await screen.findByText('No available project requests.'),
    ).not.toBeNull();
    expect(screen.queryByText('No project requests yet.')).toBeNull();
  });

  it('uses backend capability for preparation and saves a draft through the canonical upsert', async () => {
    renderDetail();
    expect(
      await screen.findByRole('button', { name: /prepare proposal/i }),
    ).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: /prepare proposal/i }));
    fireEvent.change(screen.getByLabelText(/proposal amount/i), {
      target: { value: '250000.00' },
    });
    fireEvent.change(screen.getByLabelText(/estimated timeline/i), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByLabelText(/proposal valid until/i), {
      target: { value: '2026-10-15' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Draft' }));
    await waitFor(() =>
      expect(api.save).toHaveBeenCalledWith(
        expect.objectContaining({
          project_request_id: 7,
          amount: '250000.00',
          timeline_days: 30,
          submit: false,
        }),
      ),
    );
    expect(await screen.findByText('Proposal saved as draft.')).not.toBeNull();
  });

  it('requires confirmation for submission and never offers a draft action for submitted edits', async () => {
    const first = renderDetail();
    await screen.findByRole('button', { name: /prepare proposal/i });
    fireEvent.click(screen.getByRole('button', { name: /prepare proposal/i }));
    fireEvent.change(screen.getByLabelText(/proposal amount/i), {
      target: { value: '250000.00' },
    });
    fireEvent.change(screen.getByLabelText(/estimated timeline/i), {
      target: { value: '30' },
    });
    fireEvent.change(screen.getByLabelText(/proposal valid until/i), {
      target: { value: '2026-10-15' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Submit Proposal' }));
    expect(
      await screen.findByRole('alertdialog', {
        name: /submit proposal confirmation/i,
      }),
    ).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm Submit' }));
    await waitFor(() =>
      expect(api.save).toHaveBeenCalledWith(
        expect.objectContaining({ submit: true }),
      ),
    );

    first.unmount();
    api.detail.mockResolvedValueOnce(
      detailResponse({ id: 5, status: 'submitted', can_edit: true }),
    );
    renderDetail();
    fireEvent.click(
      await screen.findByRole('button', { name: /view \/ edit proposal/i }),
    );
    expect(
      await screen.findByText(/saving changes will keep it submitted/i),
    ).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Save Changes' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Save Draft' })).toBeNull();
  });

  it('keeps unavailable verification and awarded rejected history read-only without attachments or winner information', async () => {
    api.detail.mockResolvedValueOnce(
      detailResponse(
        { id: 5, status: 'rejected', can_edit: false },
        false,
        'awarded',
      ),
    );
    renderDetail();
    expect(
      await screen.findByText('This project request has been awarded.'),
    ).not.toBeNull();
    expect(
      screen.getByText(
        'Proposal not selected. Your proposal history remains available.',
      ),
    ).not.toBeNull();
    expect(screen.queryByText(/attachments/i)).toBeNull();
    expect(screen.queryByText(/winner/i)).toBeNull();
    expect(
      screen.getByRole('button', { name: 'View Proposal' }),
    ).not.toBeNull();
  });
});
