import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const api = vi.hoisted(() => ({
  get: vi.fn(),
  create: vi.fn(),
  update: vi.fn(),
  remove: vi.fn(),
  projects: vi.fn(),
}));
vi.mock('@/lib/independent-calendar-api', () => ({
  getIndependentCalendar: api.get,
  createIndependentCalendarEvent: api.create,
  updateIndependentCalendarEvent: api.update,
  deleteIndependentCalendarEvent: api.remove,
}));
vi.mock('@/lib/independent-projects-api', () => ({
  getIndependentProjects: api.projects,
}));

import { IndependentEngineerCalendarPage } from './IndependentEngineerCalendarPage';

const event = {
  id: 9,
  title: 'Site inspection',
  description: 'Foundation review',
  type: 'inspection' as const,
  starts_at: '2026-09-15T09:00:00+00:00',
  ends_at: null,
  project: { id: 5, title: 'Villa Structural Design' },
  created_at: null,
  updated_at: null,
};
const calendar = (events = [event]) => ({
  timezone: 'Africa/Algiers',
  events: {
    data: events,
    current_page: 1,
    last_page: 1,
    per_page: 100,
    total: events.length,
  },
});
const projects = {
  currency: 'DZD',
  projects: {
    data: [
      {
        id: 5,
        title: 'Villa Structural Design',
        status: 'active',
        progress: 30,
        starts_at: null,
        ends_at: null,
        updated_at: null,
        client: null,
        category: null,
      },
    ],
    current_page: 1,
    last_page: 1,
    per_page: 20,
    total: 1,
  },
};

describe('Independent Engineer Calendar', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-09-12T12:00:00Z'));
    api.get.mockReset().mockResolvedValue(calendar());
    api.create.mockReset().mockResolvedValue({ event });
    api.update.mockReset().mockResolvedValue({ event });
    api.remove.mockReset().mockResolvedValue({ message: 'Event deleted.' });
    api.projects.mockReset().mockResolvedValue(projects);
  });
  afterEach(() => { cleanup(); vi.useRealTimers(); });
  it('renders a timezone-aware month, bounded range request, filters, and agenda', async () => {
    render(
      <MemoryRouter>
        <IndependentEngineerCalendarPage />
      </MemoryRouter>,
    );
    expect(
      await screen.findByRole('heading', { name: 'Calendar' }),
    ).not.toBeNull();
    expect(screen.getByText('Times shown in Africa/Algiers')).not.toBeNull();
    expect(screen.getByLabelText('Inspection: Site inspection')).not.toBeNull();
    await waitFor(() => expect(api.get).toHaveBeenCalled());
    expect(api.get.mock.calls.at(-1)?.[0]).toMatchObject({
      from: expect.stringMatching(/\+00:00$/),
      to: expect.stringMatching(/\+00:00$/),
    });
    fireEvent.change(screen.getByLabelText('Event type filter'), {
      target: { value: 'inspection' },
    });
    fireEvent.change(screen.getByLabelText('Project filter'), {
      target: { value: '5' },
    });
    await waitFor(() =>
      expect(api.get.mock.calls.at(-1)?.[0]).toMatchObject({
        type: 'inspection',
        project_id: 5,
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Next Month' }));
    await waitFor(() => expect(api.get.mock.calls.length).toBeGreaterThan(2));
  });

  it('creates a point event with an explicit UTC ISO timestamp and refreshes', async () => {
    render(
      <MemoryRouter>
        <IndependentEngineerCalendarPage />
      </MemoryRouter>,
    );
    await screen.findAllByText('Site inspection');
    fireEvent.click(screen.getByRole('button', { name: 'Create Event' }));
    fireEvent.change(screen.getByLabelText('Event Title'), {
      target: { value: '  Design review  ' },
    });
    fireEvent.change(screen.getByLabelText('Start'), {
      target: { value: '2026-09-16T10:00' },
    });
    fireEvent.click(screen.getAllByRole('button', { name: 'Create Event' })[1]);
    await waitFor(() =>
      expect(api.create).toHaveBeenCalledWith(
        expect.objectContaining({
          title: 'Design review',
          starts_at: '2026-09-16T09:00:00+00:00',
          ends_at: null,
        }),
      ),
    );
    expect(
      await screen.findByText('Event created successfully.'),
    ).not.toBeNull();
  });

  it('opens details, supports editing/unlinking and project navigation', async () => {
    render(
      <MemoryRouter>
        <IndependentEngineerCalendarPage />
      </MemoryRouter>,
    );
    fireEvent.click(
      await screen.findByLabelText('Inspection: Site inspection'),
    );
    expect(screen.getByText('Foundation review')).not.toBeNull();
    expect(
      screen
        .getByRole('link', { name: /Open Project: Villa Structural Design/i })
        .getAttribute('href'),
    ).toBe('/engineer/independent/projects/5');
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }));
    fireEvent.change(screen.getByLabelText('Event Project'), {
      target: { value: '' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save Changes' }));
    await waitFor(() =>
      expect(api.update).toHaveBeenCalledWith(
        9,
        expect.objectContaining({ project_id: null }),
      ),
    );
  });

  it('requires confirmation before permanent deletion and handles empty/error states safely', async () => {
    render(
      <MemoryRouter>
        <IndependentEngineerCalendarPage />
      </MemoryRouter>,
    );
    fireEvent.click(
      await screen.findByLabelText('Inspection: Site inspection'),
    );
    fireEvent.click(screen.getByRole('button', { name: 'Delete Event' }));
    expect(screen.getByText(/permanently removed/i)).not.toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Delete Event' }));
    await waitFor(() => expect(api.remove).toHaveBeenCalledWith(9));
    expect(await screen.findByText('Event deleted.')).not.toBeNull();
  });

  it('keeps calendar controls safe when Calendar or project options fail', async () => {
    api.get.mockRejectedValueOnce(new Error('network'));
    api.projects.mockRejectedValueOnce(new Error('network'));
    render(
      <MemoryRouter>
        <IndependentEngineerCalendarPage />
      </MemoryRouter>,
    );
    expect(await screen.findByText('Unable to load calendar.')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Retry' })).not.toBeNull();
    await waitFor(() =>
      expect(
        screen.getByLabelText('Project filter').hasAttribute('disabled'),
      ).toBe(true),
    );
  });
});
