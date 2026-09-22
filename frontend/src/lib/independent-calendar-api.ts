import {
  independentApi,
  independentMutation,
} from './independent-engineer-api';
import type {
  IndependentCalendarCreateInput,
  IndependentCalendarEvent,
  IndependentCalendarParams,
  IndependentCalendarResponse,
  IndependentCalendarUpdateInput,
} from '@/types/independent-calendar';

export const getIndependentCalendar = (params: IndependentCalendarParams) => {
  const query = new URLSearchParams({ from: params.from, to: params.to });
  if (params.project_id) query.set('project_id', String(params.project_id));
  if (params.type) query.set('type', params.type);
  return independentApi<IndependentCalendarResponse>(`/calendar?${query}`);
};
export const createIndependentCalendarEvent = (
  input: IndependentCalendarCreateInput,
) =>
  independentMutation<{ event: IndependentCalendarEvent }>('/calendar', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
export const updateIndependentCalendarEvent = (
  id: number,
  input: IndependentCalendarUpdateInput,
) =>
  independentMutation<{ event: IndependentCalendarEvent }>(`/calendar/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });
export const deleteIndependentCalendarEvent = (id: number) =>
  independentMutation<{ message: string }>(`/calendar/${id}`, {
    method: 'DELETE',
  });
