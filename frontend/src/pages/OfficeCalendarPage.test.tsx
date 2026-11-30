import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { OfficeApiError } from '@/lib/office-api';
const mocks = vi.hoisted(() => ({
  list: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  projects: vi.fn(),
}));
vi.mock('@/lib/office-calendar-api', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/office-calendar-api')
  >('@/lib/office-calendar-api');
  return {
    ...actual,
    listOfficeCalendarEvents: mocks.list,
    createOfficeCalendarEvent: mocks.create,
    updateOfficeCalendarEvent: mocks.update,
    deleteOfficeCalendarEvent: mocks.remove,
  };
});
vi.mock('@/lib/office-projects-api', async () => {
  const actual = await vi.importActual<
    typeof import('@/lib/office-projects-api')
  >('@/lib/office-projects-api');
  return { ...actual, listOfficeProjects: mocks.projects };
});
import { OfficeCalendarPage } from './OfficeCalendarPage';
const event = {
  id: 1,
  title: 'Site inspection',
  description: 'Review completed foundations.',
  type: 'inspection' as const,
  starts_at: '2026-09-10T09:00:00+00:00',
  ends_at: '2026-09-10T10:00:00+00:00',
  project: { id: 5, title: 'Office Tower Design' },
  created_at: null,
  updated_at: null,
};
const response = {
  timezone: 'Africa/Algiers',
  events: {
    data: [event],
    current_page: 1,
    last_page: 1,
    per_page: 100,
    total: 1,
  },
};
const projectResponse = {
  projects: {
    data: [
      {
        id: 5,
        title: 'Office Tower Design',
        status: 'completed',
        progress: 100,
        starts_at: null,
        ends_at: null,
        updated_at: null,
        client: null,
        category: null,
        assigned_engineers_count: 0,
        contract: null,
        financial: null,
      },
    ],
    current_page: 1,
    last_page: 1,
    per_page: 12,
    total: 1,
  },
};
const renderPage = () =>
  render(
    <MemoryRouter>
      <OfficeCalendarPage />
    </MemoryRouter>,
  );
describe('OfficeCalendarPage', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-09-12T12:00:00Z'));
    mocks.list.mockReset().mockResolvedValue(response);
    mocks.projects.mockReset().mockResolvedValue(projectResponse);
    mocks.create.mockReset().mockResolvedValue({ event });
    mocks.update.mockReset().mockResolvedValue({ event });
    mocks.remove.mockReset().mockResolvedValue({ message: 'Event deleted.' });
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  it('loads a bounded range, displays Office timezone, events, and upcoming agenda', async () => {
    renderPage();
    expect((await screen.findAllByText('Site inspection')).length).toBeGreaterThan(0);
    expect(screen.getByText('Times shown in Africa/Algiers')).toBeTruthy();
    await waitFor(() =>
      expect(mocks.list).toHaveBeenCalledWith(
        expect.objectContaining({
          from: expect.stringMatching(/[+-]\d{2}:\d{2}$/),
          to: expect.stringMatching(/[+-]\d{2}:\d{2}$/),
        }),
      ),
    );
    expect(screen.getByText('Upcoming Events')).toBeTruthy();
  });
  it('sends project/type filters and month navigation as bounded API filters', async () => {
    renderPage();
    await screen.findAllByText('Site inspection');
    fireEvent.change(screen.getByLabelText('Project filter'), {
      target: { value: '5' },
    });
    fireEvent.change(screen.getByLabelText('Event type filter'), {
      target: { value: 'inspection' },
    });
    await waitFor(() =>
      expect(mocks.list).toHaveBeenLastCalledWith(
        expect.objectContaining({
          project_id: 5,
          type: 'inspection',
          from: expect.any(String),
          to: expect.any(String),
        }),
      ),
    );
    fireEvent.click(screen.getByLabelText('Next Month'));
    await waitFor(() =>
      expect(mocks.list.mock.calls.length).toBeGreaterThan(2),
    );
  });
  it('creates a timezone-aware event and validates the form safely', async () => {
    renderPage();
    await screen.findAllByText('Site inspection');
    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'Create Event' })[1]);
    expect(await screen.findByText('Title is required.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Title'), {
      target: { value: 'Client review' },
    });
    fireEvent.change(screen.getByLabelText('Start'), {
      target: { value: '2026-09-10T10:00' },
    });
    fireEvent.change(screen.getByLabelText('End'), {
      target: { value: '2026-09-10T11:00' },
    });
    fireEvent.change(screen.getByLabelText('Description'), {
      target: { value: 'Review scope.' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Create Event' })[1]);
    await waitFor(() =>
      expect(mocks.create).toHaveBeenCalledWith(
        expect.objectContaining({
          starts_at: '2026-09-10T09:00:00+00:00',
          ends_at: '2026-09-10T10:00:00+00:00',
          description: 'Review scope.',
        }),
      ),
    );
  });
  it('opens details, preserves edit instant, maps 422 errors, and confirms deletion', async () => {
    renderPage();
    await screen.findAllByText('Site inspection');
    fireEvent.click(
      screen.getByRole('button', { name: 'Inspection: Site inspection' }),
    );
    expect(await screen.findByText('Event Details')).toBeTruthy();
    expect(
      screen.getByRole('link', { name: /Open Project/ }).getAttribute('href'),
    ).toBe('/office/projects/5');
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    expect(await screen.findByDisplayValue('2026-09-10T10:00')).toBeTruthy();
    mocks.update.mockRejectedValueOnce(
      new OfficeApiError('bad', 422, { title: ['Title is invalid.'] }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    expect(await screen.findByText('Title is invalid.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    fireEvent.click(
      screen.getByRole('button', { name: 'Inspection: Site inspection' }),
    );
    expect(await screen.findByText('Event Details')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Event' }));
    expect(await screen.findByText(/permanently removed/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
    expect(mocks.remove).not.toHaveBeenCalled();
    fireEvent.click(
      screen.getByRole('button', { name: 'Inspection: Site inspection' }),
    );
    await screen.findByText('Event Details');
    fireEvent.click(screen.getByRole('button', { name: 'Delete Event' }));
    fireEvent.click(screen.getByRole('button', { name: 'Delete Event' }));
    await waitFor(() => expect(mocks.remove).toHaveBeenCalledWith(1));
  });
});
