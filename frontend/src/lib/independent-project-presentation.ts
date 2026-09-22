import type { IndependentProjectStatus } from '@/types/independent-projects';

export const formatIndependentProjectDate = (value: string | null) =>
  value
    ? new Intl.DateTimeFormat(undefined, { dateStyle: 'medium' }).format(
        new Date(value),
      )
    : 'Not set';

export const independentProjectStatusLabel = (value: string) =>
  value.replace(/_/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());

export const independentProjectStatusTone = (
  status: IndependentProjectStatus,
) =>
  status === 'completed'
    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200'
    : status === 'cancelled'
      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950/40 dark:text-rose-200'
      : status === 'active'
        ? 'bg-blue-100 text-blue-800 dark:bg-blue-950/40 dark:text-blue-200'
        : 'bg-amber-100 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200';
