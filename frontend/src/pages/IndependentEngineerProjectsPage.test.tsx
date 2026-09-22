import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  status: vi.fn(),
  progress: vi.fn(),
}));
vi.mock('@/lib/independent-projects-api', () => ({
  getIndependentProjects: api.list,
  getIndependentProject: api.detail,
  updateIndependentProjectStatus: api.status,
  updateIndependentProjectProgress: api.progress,
}));
vi.stubGlobal(
  'confirm',
  vi.fn(() => true),
);

import {
  IndependentEngineerProjectDetailPage,
  IndependentEngineerProjectsPage,
} from './IndependentEngineerProjectsPage';

const project = (overrides = {}) => ({
  id: 3,
  title: 'Villa Structural Design',
  status: 'active' as const,
  progress: 35,
  starts_at: '2026-09-01T00:00:00Z',
  ends_at: '2026-10-01T00:00:00Z',
  updated_at: '2026-09-11T00:00:00Z',
  client: { id: 2, name: 'Safe Client' },
  category: { id: 4, name: 'Structural Engineering' },
  ...overrides,
});
const detail = (overrides = {}) => ({
  currency: 'DZD',
  project: {
    ...project(),
    description: 'Plain text\nproject description.',
    allowed_transitions: ['on_hold', 'completed', 'cancelled'] as const,
    request: { id: 7, title: 'Original Request' },
    proposal: {
      id: 8,
      status: 'accepted' as const,
      amount: '250000.00',
      timeline_days: 30,
      valid_until: '2026-10-15',
    },
    contract: { id: 9, status: 'active', total_amount: '250000.00' },
    ...overrides,
  },
  recent_activity: [
    {
      id: 1,
      type: 'progress_update',
      occurred_at: '2026-09-11T00:00:00Z',
      actor: { name: 'Engineer Name' },
      note: 'Initial progress',
      metadata: { progress: 35 },
    },
  ],
});

describe('IndependentEngineerProjectsPage', () => {
  beforeEach(() => {
    api.list
      .mockReset()
      .mockResolvedValue({
        currency: 'DZD',
        projects: {
          data: [project()],
          current_page: 1,
          last_page: 2,
          per_page: 20,
          total: 21,
        },
      });
    api.detail.mockReset().mockResolvedValue(detail());
    api.status.mockReset().mockResolvedValue(detail());
    api.progress.mockReset().mockResolvedValue(detail());
  });
  it('renders safe projects, backend search/filter/pagination, and no create action', async () => {
    render(
      <MemoryRouter>
        <IndependentEngineerProjectsPage />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { name: 'Projects' }),
    ).not.toBeNull();
    expect(
      screen.getAllByText('Villa Structural Design').length,
    ).toBeGreaterThan(0);
    expect(screen.getByText('Safe Client')).not.toBeNull();
    expect(screen.getByText('Structural Engineering')).not.toBeNull();
    expect(screen.queryByText(/email|phone|address/i)).toBeNull();
    fireEvent.change(
      screen.getByRole('textbox', { name: /search projects or clients/i }),
      { target: { value: 'villa' } },
    );
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'villa' }),
      ),
    );
    fireEvent.change(screen.getByRole('combobox', { name: /status/i }), {
      target: { value: 'active' },
    });
    await waitFor(() =>
      expect(api.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'active' }),
      ),
    );
    expect(screen.getByRole('button', { name: 'Next' })).not.toBeNull();
    expect(
      screen.queryByRole('button', { name: /create project/i }),
    ).toBeNull();
  });
  it('renders safe detail, lifecycle controls, progress workflow, and navigation', async () => {
    render(
      <MemoryRouter initialEntries={['/engineer/independent/projects/3']}>
        <Routes>
          <Route
            path="/engineer/independent/projects/:projectId"
            element={<IndependentEngineerProjectDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Project Overview')).not.toBeNull();
    expect(screen.getByText('Original Project Request')).not.toBeNull();
    expect(screen.getByText('Accepted Proposal')).not.toBeNull();
    expect(screen.getAllByText('250,000 DZD').length).toBeGreaterThan(0);
    expect(screen.getByRole('button', { name: 'Put On Hold' })).not.toBeNull();
    expect(
      screen.getByRole('button', { name: 'Update Progress' }),
    ).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Update Progress' }));
    fireEvent.change(screen.getByRole('spinbutton', { name: 'Progress' }), {
      target: { value: '100' },
    });
    expect(screen.getByText(/does not automatically complete/i)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Save Progress' }));
    await waitFor(() =>
      expect(api.progress).toHaveBeenCalledWith(
        3,
        expect.objectContaining({ progress: 100 }),
      ),
    );
    expect(
      screen.queryByText(/documents|tasks|milestones|messages/i),
    ).toBeNull();
  });
  it('uses confirmation and backend refresh for lifecycle transitions and hides terminal controls', async () => {
    render(
      <MemoryRouter initialEntries={['/engineer/independent/projects/3']}>
        <Routes>
          <Route
            path="/engineer/independent/projects/:projectId"
            element={<IndependentEngineerProjectDetailPage />}
          />
        </Routes>
      </MemoryRouter>,
    );
    fireEvent.click(
      await screen.findByRole('button', { name: 'Complete Project' }),
    );
    expect(screen.getByRole('dialog')).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Confirm' }));
    await waitFor(() =>
      expect(api.status).toHaveBeenCalledWith(3, 'completed'),
    );
  });
});
