import { officeApi, officeMutation } from './office-api';
import type { Pagination } from './office-projects-api';
import { calendarEventTypes, type CalendarEventType } from './calendar-types';

export const officeCalendarTypes = calendarEventTypes;
export type OfficeCalendarEventType = CalendarEventType;
export type OfficeCalendarProject = { id: number; title: string };
export type OfficeCalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  type: OfficeCalendarEventType;
  starts_at: string;
  ends_at: string | null;
  project: OfficeCalendarProject | null;
  created_at: string | null;
  updated_at: string | null;
};
export type OfficeCalendarFilters = {
  from: string;
  to: string;
  project_id?: number;
  type?: OfficeCalendarEventType;
};
export type OfficeCalendarResponse = {
  timezone: string;
  events: Pagination<OfficeCalendarEvent>;
};
export type OfficeCalendarEventInput = {
  title: string;
  type: OfficeCalendarEventType;
  project_id?: number | null;
  starts_at: string;
  ends_at?: string | null;
  description?: string | null;
};

export const listOfficeCalendarEvents = (filters: OfficeCalendarFilters) => {
  const query = new URLSearchParams({ from: filters.from, to: filters.to });
  if (filters.project_id) query.set('project_id', String(filters.project_id));
  if (filters.type) query.set('type', filters.type);
  return officeApi<OfficeCalendarResponse>(`/calendar?${query}`);
};
export const createOfficeCalendarEvent = (input: OfficeCalendarEventInput) =>
  officeMutation<{ event: OfficeCalendarEvent }>('/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
export const updateOfficeCalendarEvent = (
  id: number,
  input: Partial<OfficeCalendarEventInput>,
) =>
  officeMutation<{ event: OfficeCalendarEvent }>(`/calendar/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
export const deleteOfficeCalendarEvent = (id: number) =>
  officeMutation<{ message: string }>(`/calendar/${id}`, { method: 'DELETE' });
