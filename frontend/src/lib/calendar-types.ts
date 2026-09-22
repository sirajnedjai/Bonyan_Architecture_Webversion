export const calendarEventTypes = [
  'meeting',
  'milestone',
  'deadline',
  'inspection',
  'review',
  'proposal_deadline',
] as const;

export type CalendarEventType = (typeof calendarEventTypes)[number];

export const calendarEventLabels: Record<CalendarEventType, string> = {
  meeting: 'Meeting',
  milestone: 'Milestone',
  deadline: 'Deadline',
  inspection: 'Inspection',
  review: 'Review',
  proposal_deadline: 'Proposal Deadline',
};

export const calendarEventTone: Record<CalendarEventType, string> = {
  meeting: 'bg-sky-100 text-sky-800 dark:bg-sky-950/50 dark:text-sky-100',
  milestone:
    'bg-violet-100 text-violet-800 dark:bg-violet-950/50 dark:text-violet-100',
  deadline: 'bg-red-100 text-red-800 dark:bg-red-950/50 dark:text-red-100',
  inspection:
    'bg-amber-100 text-amber-900 dark:bg-amber-950/50 dark:text-amber-100',
  review:
    'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-100',
  proposal_deadline:
    'bg-orange-100 text-orange-900 dark:bg-orange-950/50 dark:text-orange-100',
};
