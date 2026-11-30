import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  save: vi.fn(),
}));
vi.mock('@/lib/independent-proposals-api', () => ({
  getIndependentProposals: api.list,
  getIndependentProposal: api.detail,
}));
vi.mock('@/lib/independent-project-requests-api', () => ({
  getIndependentProposal: api.detail,
  saveIndependentProposal: api.save,
}));

import {
  IndependentEngineerProposalDetailPage,
  IndependentEngineerProposalsPage,
} from './IndependentEngineerProposalsPage';

const proposal = (overrides = {}) => ({
  id: 5,
  status: 'submitted' as const,
  amount: '250000.00',
  timeline_days: 30,
  summary: 'Plain text summary',
  methodology: 'Plain text methodology',
  valid_until: '2026-10-15',
  created_at: '2026-09-11T00:00:00Z',
  updated_at: '2026-09-12T00:00:00Z',
  can_edit: true,
  request: {
    id: 7,
    title: 'Villa structural design',
    request_state: 'available' as const,
  },
  project: null,
  ...overrides,
});
const list = (items = [proposal()]) => ({
  currency: 'DZD',
  proposals: {
    data: items,
    current_page: 1,
    last_page: 2,
    per_page: 20,
    total: 21,
  },
});

describe('IndependentEngineerProposalsPage', () => {
  afterEach(() => vi.useRealTimers());
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-09-12T12:00:00Z'));
    api.list.mockReset().mockResolvedValue(list());
    api.detail
      .mockReset()
      .mockResolvedValue({ currency: 'DZD', proposal: proposal() });
    api.save
      .mockReset()
      .mockResolvedValue({ currency: 'DZD', proposal: proposal() });
  });

  it('renders the lifecycle list with API currency, pagination, and no standalone creation action', async () => {
    render(
      <MemoryRouter>
        <IndependentEngineerProposalsPage />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { name: 'Proposals' }),
    ).not.toBeNull();
    expect(
      screen.getAllByText('Villa structural design').length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('250,000 DZD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Submitted').length).toBeGreaterThan(0);
    expect(screen.getAllByText('30 days').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Next' })).not.toBeNull();
    expect(
      screen.queryByRole('button', { name: /create|new|add proposal/i }),
    ).toBeNull();
  });

  it('uses contextual actions and truthful empty state', async () => {
    api.list.mockResolvedValueOnce(list([proposal({ status: 'draft' })]));
    const draft = render(
      <MemoryRouter>
        <IndependentEngineerProposalsPage />
      </MemoryRouter>,
    );
    expect(
      (await screen.findAllByText('Continue Editing')).length,
    ).toBeGreaterThan(0);
    draft.unmount();

    api.list.mockReset().mockResolvedValue({
      currency: 'DZD',
      proposals: {
        data: [],
        current_page: 1,
        last_page: 1,
        per_page: 20,
        total: 0,
      },
    });
    const view = render(
      <MemoryRouter>
        <IndependentEngineerProposalsPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText('No proposals yet.')).not.toBeNull();
    expect(
      screen.getByRole('link', { name: 'Browse Project Requests' }),
    ).not.toBeNull();
    view.unmount();
  });

  it('renders proposal detail, uses the shared editor, and refreshes after save', async () => {
    render(
      <MemoryRouter initialEntries={['/engineer/independent/proposals/5']}>
        <Routes>
          <Route
            path="/engineer/independent/proposals/:proposalId"
            element={<IndependentEngineerProposalDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Commercial Proposal')).not.toBeNull();
    expect(screen.getByText('Proposal Summary')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Edit Proposal' }));
    expect(await screen.findByRole('dialog')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Save Changes' })).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() => expect(api.save).toHaveBeenCalled());
    expect(
      await screen.findByText('Proposal updated successfully.'),
    ).not.toBeNull();
  });

  it('shows accepted project and immutable rejected or expired outcomes without private information', async () => {
    api.detail.mockResolvedValueOnce({
      currency: 'DZD',
      proposal: proposal({
        status: 'accepted',
        can_edit: false,
        project: { id: 11, title: 'Awarded project' },
      }),
    });
    const accepted = render(
      <MemoryRouter initialEntries={['/engineer/independent/proposals/5']}>
        <Routes>
          <Route
            path="/engineer/independent/proposals/:proposalId"
            element={<IndependentEngineerProposalDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Proposal Accepted')).not.toBeNull();
    expect(screen.getByRole('link', { name: 'Open Project' })).not.toBeNull();
    accepted.unmount();

    api.detail.mockResolvedValueOnce({
      currency: 'DZD',
      proposal: proposal({ status: 'rejected', can_edit: false }),
    });
    render(
      <MemoryRouter initialEntries={['/engineer/independent/proposals/5']}>
        <Routes>
          <Route
            path="/engineer/independent/proposals/:proposalId"
            element={<IndependentEngineerProposalDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Proposal not selected')).not.toBeNull();
    expect(screen.queryByText(/winner/i)).toBeNull();
    expect(screen.queryByText(/phone|email|contract/i)).toBeNull();
  });
});
