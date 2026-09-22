import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';

const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  detail: vi.fn(),
  assign: vi.fn(),
  unassign: vi.fn(),
  transition: vi.fn(),
  officeApi: vi.fn(),
}));

vi.mock('@/lib/office-projects-api', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/office-projects-api')
  >('@/lib/office-projects-api');
  return {
    ...actual,
    listOfficeProjects: mocks.list,
    getOfficeProject: mocks.detail,
    assignOfficeProjectEngineer: mocks.assign,
    unassignOfficeProjectEngineer: mocks.unassign,
    transitionOfficeProjectStatus: mocks.transition,
  };
});
vi.mock('@/lib/office-api', async () => {
  const actual =
    await vi.importActual<typeof import('@/lib/office-api')>(
      '@/lib/office-api',
    );
  return { ...actual, officeApi: mocks.officeApi };
});

import {
  OfficeProjectDetailPage,
  OfficeProjectsPage,
} from './OfficeProjectsPage';

const item = {
  id: 8,
  title: 'Office Tower Design',
  status: 'active' as const,
  progress: 35,
  starts_at: '2026-08-23T00:00:00Z',
  ends_at: '2026-10-02T00:00:00Z',
  updated_at: '2026-09-02T00:00:00Z',
  client: { id: 2, name: 'Amina Client' },
  category: { id: 3, name: 'Structural Design' },
  assigned_engineers_count: 2,
  contract: { id: 5, status: 'active', total_amount: '1500000.00' },
  financial: {
    recorded_payments: '400000.00',
    outstanding_amount: '1100000.00',
  },
};
const page = {
  projects: {
    data: [item],
    current_page: 1,
    last_page: 2,
    per_page: 12,
    total: 13,
  },
};
const detail = {
  ...item,
  allowed_transitions: ['on_hold', 'completed', 'cancelled'] as const,
  description: 'Structural delivery for a client office tower.',
  created_at: '2026-08-20T00:00:00Z',
  client: {
    id: 2,
    name: 'Amina Client',
    email: 'amina@example.test',
    phone: '0550000000',
  },
  project_request: {
    id: 4,
    title: 'Tower request',
    description: 'Client request scope.',
    target_execution_date: '2026-10-10T00:00:00Z',
  },
  accepted_quotation: {
    id: 9,
    amount: '1500000.00',
    timeline_days: 120,
    summary: 'Accepted proposal.',
    methodology: 'Structural methodology.',
    submitted_at: '2026-08-21T00:00:00Z',
    status: 'accepted',
  },
  contract: {
    id: 5,
    status: 'pending',
    total_amount: '1500000.00',
    signed_at: null,
    financial: {
      contract_value: '1500000.00',
      recorded_payments: '400000.00',
      outstanding_amount: '1100000.00',
    },
  },
  assignments: [
    {
      engineer_id: 11,
      name: 'Nora Engineer',
      specialization: 'Structural',
      assignment_role: 'Lead Engineer',
      assigned_at: '2026-08-25T00:00:00Z',
      is_available: true,
    },
  ],
  documents: {
    count: 1,
    latest: [
      {
        id: 2,
        name: 'drawing.pdf',
        category: 'technical',
        uploaded_at: '2026-08-26T00:00:00Z',
      },
    ],
  },
  calendar: {
    count: 1,
    upcoming: [
      {
        id: 3,
        title: 'Site inspection',
        type: 'inspection',
        starts_at: '2026-09-10T00:00:00Z',
        ends_at: null,
      },
    ],
  },
  work_summary: {
    tasks_total: 8,
    tasks_completed: 4,
    milestones_total: 5,
    milestones_completed: 2,
  },
};

const renderList = () =>
  render(
    <MemoryRouter>
      <OfficeProjectsPage />
    </MemoryRouter>,
  );
const renderDetail = () =>
  render(
    <MemoryRouter initialEntries={['/office/projects/8']}>
      <Routes>
        <Route
          path="/office/projects/:projectId"
          element={<OfficeProjectDetailPage />}
        />
      </Routes>
    </MemoryRouter>,
  );

describe('OfficeProjectsPage', () => {
  afterEach(cleanup);
  beforeEach(() => {
    mocks.list.mockReset().mockResolvedValue(page);
    mocks.detail.mockReset().mockResolvedValue({ project: detail });
    mocks.assign.mockReset().mockResolvedValue({ message: 'ok' });
    mocks.unassign.mockReset().mockResolvedValue({ message: 'ok' });
    mocks.transition.mockReset().mockResolvedValue({
      message: 'ok',
      project: { id: 8, status: 'completed', progress: 100 },
    });
    mocks.officeApi.mockReset().mockResolvedValue({
      engineers: {
        data: [
          {
            id: 11,
            full_name: 'Nora Engineer',
            specialization: 'Structural',
            status: 'active',
            is_available: true,
          },
        ],
        current_page: 1,
        last_page: 1,
        per_page: 12,
        total: 1,
      },
    });
  });

  it('renders project, client, status, progress, team, contract value, and outstanding balance', async () => {
    renderList();
    expect(
      (await screen.findAllByText('Office Tower Design')).length,
    ).toBeGreaterThan(0);
    expect(screen.getAllByText('Amina Client').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Active').length).toBeGreaterThan(0);
    expect(screen.getAllByText('35%').length).toBeGreaterThan(0);
    expect(screen.getAllByText('2 Engineers').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1,500,000.00 DZD').length).toBeGreaterThan(0);
    expect(screen.getAllByText('1,100,000.00 DZD').length).toBeGreaterThan(0);
  });

  it('sends search and status filters to the backend and paginates', async () => {
    renderList();
    await screen.findAllByText('Office Tower Design');
    fireEvent.change(screen.getByLabelText('Search projects or clients'), {
      target: { value: 'Amina' },
    });
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ search: 'Amina' }),
      ),
    );
    fireEvent.change(screen.getByLabelText('Project status'), {
      target: { value: 'active' },
    });
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ status: 'active' }),
      ),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({ page: 2 }),
      ),
    );
  });

  it('uses an honest empty state and does not render raw backend errors', async () => {
    mocks.list.mockResolvedValueOnce({
      projects: { ...page.projects, data: [], total: 0 },
    });
    renderList();
    expect(await screen.findByText('No projects yet')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: 'View Project Requests' }),
    ).toBeTruthy();
    cleanup();
    mocks.list.mockRejectedValueOnce(
      new Error('SQLSTATE sensitive database detail'),
    );
    renderList();
    expect(await screen.findByText('Unable to load projects.')).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE/)).toBeNull();
  });

  it('renders a complete, read-only project detail with safe summaries', async () => {
    renderDetail();
    expect(
      await screen.findByText('Structural delivery for a client office tower.'),
    ).toBeTruthy();
    expect(screen.getByText('amina@example.test')).toBeTruthy();
    expect(screen.getByText('Tower request')).toBeTruthy();
    expect(screen.getByText('Accepted proposal.')).toBeTruthy();
    expect(screen.getAllByText('Project Status').length).toBeGreaterThan(0);
    expect(screen.getAllByText('Nora Engineer').length).toBeGreaterThan(0);
    expect(screen.getByText('drawing.pdf')).toBeTruthy();
    expect(screen.getByText('Site inspection')).toBeTruthy();
    expect(screen.getByText('4 / 8 completed')).toBeTruthy();
    expect(screen.getByText('2 / 5 completed')).toBeTruthy();
    expect(
      screen
        .getByRole('link', { name: 'View All Project Documents' })
        .getAttribute('href'),
    ).toBe('/office/documents?project_id=8');
    expect(
      screen.getByRole('button', { name: 'Complete Project' }),
    ).toBeTruthy();
  });

  it('reuses project assignment APIs and requires confirmation before unassigning', async () => {
    renderDetail();
    await screen.findByText('Nora Engineer');
    fireEvent.click(screen.getByRole('button', { name: 'Assign Engineer' }));
    expect(
      await screen.findByRole('dialog', { name: 'Assign Engineer' }),
    ).toBeTruthy();
    await screen.findByRole('option', { name: /Nora Engineer/ });
    fireEvent.change(screen.getByLabelText('Office Engineer'), {
      target: { value: '11' },
    });
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Assign Engineer' }).at(-1)!,
    );
    await waitFor(() =>
      expect(mocks.assign).toHaveBeenCalledWith(8, 11, undefined),
    );
    await screen.findByText('Team');
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Unassign' }).at(-1)!,
    );
    expect(
      await screen.findByRole('dialog', { name: 'Remove project assignment?' }),
    ).toBeTruthy();
    expect(mocks.unassign).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Unassign' }).at(-1)!,
    );
    await waitFor(() => expect(mocks.unassign).toHaveBeenCalledWith(8, 11));
  });

  it('keeps assignment history visible but hides mutable assignment controls for completed projects', async () => {
    mocks.detail.mockResolvedValueOnce({
      project: { ...detail, status: 'completed' as const },
    });
    renderDetail();
    expect(await screen.findByText('Nora Engineer')).toBeTruthy();
    expect(
      screen.queryByRole('button', { name: 'Assign Engineer' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Unassign' })).toBeNull();
  });

  it('renders only backend-provided lifecycle actions and requires confirmation before transitioning', async () => {
    renderDetail();
    expect(
      await screen.findByRole('button', { name: 'Put On Hold' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('button', { name: 'Complete Project' }),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Start Project' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Complete Project' }));
    expect(
      await screen.findByRole('dialog', { name: 'Complete Project?' }),
    ).toBeTruthy();
    expect(mocks.transition).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getAllByRole('button', { name: 'Complete Project' }).at(-1)!,
    );
    await waitFor(() =>
      expect(mocks.transition).toHaveBeenCalledWith(8, 'completed'),
    );
  });

  it('does not show lifecycle controls for completed or cancelled projects', async () => {
    mocks.detail.mockResolvedValueOnce({
      project: {
        ...detail,
        status: 'completed' as const,
        allowed_transitions: [],
      },
    });
    renderDetail();
    await screen.findByText('Nora Engineer');
    expect(
      screen.queryByRole('button', { name: 'Complete Project' }),
    ).toBeNull();
    expect(screen.queryByRole('button', { name: 'Cancel Project' })).toBeNull();
  });

  it('renders a safe Office-scoped not-found state for unavailable project details', async () => {
    mocks.detail.mockRejectedValueOnce(
      new OfficeApiError('SQLSTATE sensitive detail', 404),
    );
    renderDetail();
    expect(
      await screen.findByRole('heading', { name: 'Project not found' }),
    ).toBeTruthy();
    expect(
      screen.getByText('This project is not available to your office.'),
    ).toBeTruthy();
    expect(screen.queryByText(/SQLSTATE/)).toBeNull();
  });
});
