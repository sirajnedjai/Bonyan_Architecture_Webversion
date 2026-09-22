import type { Pagination } from './independent-projects';
import type { CalendarEventType } from '@/lib/calendar-types';

export type IndependentCalendarType = CalendarEventType;
export type IndependentCalendarProjectSummary = { id: number; title: string };
export type IndependentCalendarEvent = {
  id: number;
  title: string;
  description: string | null;
  type: IndependentCalendarType;
  starts_at: string;
  ends_at: string | null;
  project: IndependentCalendarProjectSummary | null;
  created_at: string | null;
  updated_at: string | null;
};
export type IndependentCalendarResponse = {
  timezone: string;
  events: Pagination<IndependentCalendarEvent>;
};
export type IndependentCalendarParams = {
  from: string;
  to: string;
  project_id?: number;
  type?: IndependentCalendarType;
};
export type IndependentCalendarCreateInput = {
  title: string;
  type: IndependentCalendarType;
  project_id?: number | null;
  starts_at: string;
  ends_at?: string | null;
  description?: string | null;
};
export type IndependentCalendarUpdateInput =
  Partial<IndependentCalendarCreateInput>;
