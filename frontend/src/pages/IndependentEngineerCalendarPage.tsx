import {
  type FormEvent,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  CalendarAgenda,
  CalendarMonthGrid,
} from '@/components/calendar/CalendarPresentation';
import { Button, Modal } from '@/components/ui';
import {
  calendarDateParts,
  calendarDateTimeInput,
  calendarLocalToIso,
  formatCalendarDate,
  formatCalendarMonth,
  formatCalendarTime,
  rangeForMonthGrid,
} from '@/lib/calendar-dates';
import {
  calendarEventLabels,
  calendarEventTone,
  calendarEventTypes,
} from '@/lib/calendar-types';
import {
  createIndependentCalendarEvent,
  deleteIndependentCalendarEvent,
  getIndependentCalendar,
  updateIndependentCalendarEvent,
} from '@/lib/independent-calendar-api';
import { getIndependentProjects } from '@/lib/independent-projects-api';
import { OfficeApiError } from '@/lib/office-api';
import type {
  IndependentCalendarCreateInput,
  IndependentCalendarEvent,
  IndependentCalendarType,
} from '@/types/independent-calendar';
import type { IndependentProjectListItem } from '@/types/independent-projects';

type FormValue = {
  title: string;
  type: IndependentCalendarType;
  project_id: string;
  starts_at: string;
  ends_at: string;
  description: string;
};
const blankForm = (date = ''): FormValue => ({
  title: '',
  type: 'meeting',
  project_id: '',
  starts_at: date ? `${date}T09:00` : '',
  ends_at: '',
  description: '',
});
const fieldError = (error: unknown) =>
  error instanceof OfficeApiError && error.status === 422
    ? Object.fromEntries(
        Object.entries(error.errors ?? {}).map(([key, values]) => [
          key,
          values[0] ?? 'Please review this field.',
        ]),
      )
    : null;

export const IndependentEngineerCalendarPage = () => {
  const initial = calendarDateParts(new Date(), 'UTC');
  const [month, setMonth] = useState({
    year: initial.year,
    month: initial.month,
  });
  const [timezone, setTimezone] = useState('UTC');
  const [events, setEvents] = useState<IndependentCalendarEvent[] | null>(null);
  const [projects, setProjects] = useState<IndependentProjectListItem[]>([]);
  const [projectsFailed, setProjectsFailed] = useState(false);
  const [projectId, setProjectId] = useState('');
  const [type, setType] = useState<IndependentCalendarType | ''>('');
  const [error, setError] = useState(false);
  const [notice, setNotice] = useState('');
  const [selected, setSelected] = useState<IndependentCalendarEvent | null>(
    null,
  );
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<IndependentCalendarEvent | null>(null);
  const [draftDate, setDraftDate] = useState('');
  const [deleting, setDeleting] = useState<IndependentCalendarEvent | null>(
    null,
  );
  const range = useMemo(
    () => rangeForMonthGrid(month.year, month.month, timezone),
    [month, timezone],
  );
  const load = useCallback(async () => {
    if (!range.from || !range.to) return;
    setError(false);
    try {
      const response = await getIndependentCalendar({
        from: range.from,
        to: range.to,
        project_id: projectId ? Number(projectId) : undefined,
        type: type || undefined,
      });
      setTimezone(response.timezone);
      setEvents(response.events.data);
    } catch {
      setError(true);
    }
  }, [projectId, range.from, range.to, type]);
  useEffect(() => {
    void load();
  }, [load]);
  useEffect(() => {
    let active = true;
    getIndependentProjects()
      .then(async (first) => {
        const rest = await Promise.all(
          Array.from(
            { length: Math.max(0, first.projects.last_page - 1) },
            (_, index) => getIndependentProjects({ page: index + 2 }),
          ),
        );
        if (active)
          setProjects([
            ...first.projects.data,
            ...rest.flatMap((page) => page.projects.data),
          ]);
      })
      .catch(() => {
        if (active) setProjectsFailed(true);
      });
    return () => {
      active = false;
    };
  }, []);
  const changeMonth = (delta: number) =>
    setMonth(({ year, month: current }) => {
      const date = new Date(Date.UTC(year, current - 1 + delta, 1));
      return { year: date.getUTCFullYear(), month: date.getUTCMonth() + 1 };
    });
  const today = () => {
    const now = calendarDateParts(new Date(), timezone);
    setMonth({ year: now.year, month: now.month });
  };
  const openCreate = (date = '') => {
    setEditing(null);
    setDraftDate(date);
    setFormOpen(true);
  };
  const upcoming = (events ?? [])
    .filter((event) => new Date(event.starts_at).getTime() >= Date.now())
    .sort((a, b) => a.starts_at.localeCompare(b.starts_at))
    .slice(0, 8);
  return (
    <div className="space-y-6 pb-8">
      <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.18em] text-[#b4872c]">
            Engineer workspace
          </p>
          <h1 className="mt-2 text-3xl font-bold text-[#14213d] dark:text-white">
            Calendar
          </h1>
          <p className="mt-2 text-slate-600 dark:text-slate-300">
            Plan meetings, inspections, deadlines, and project activities.
          </p>
        </div>
        <Button onClick={() => openCreate()}>
          <Plus size={17} />
          Create Event
        </Button>
      </header>
      {notice ? (
        <p
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800 dark:border-emerald-900 dark:bg-emerald-950/40 dark:text-emerald-100"
        >
          {notice}
        </p>
      ) : null}
      <section className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2">
            <Button size="sm" variant="outline" onClick={today}>
              Today
            </Button>
            <Button
              size="icon"
              variant="outline"
              aria-label="Previous Month"
              onClick={() => changeMonth(-1)}
            >
              <ChevronLeft size={18} />
            </Button>
            <h2 className="min-w-40 text-center text-lg font-bold text-[#14213d] dark:text-white">
              {formatCalendarMonth(month.year, month.month, timezone)}
            </h2>
            <Button
              size="icon"
              variant="outline"
              aria-label="Next Month"
              onClick={() => changeMonth(1)}
            >
              <ChevronRight size={18} />
            </Button>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Times shown in {timezone}
          </p>
        </div>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <label className="grid gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            Project
            <select
              aria-label="Project filter"
              disabled={projectsFailed}
              value={projectId}
              onChange={(event) => setProjectId(event.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Projects</option>
              {projects.map((project) => (
                <option key={project.id} value={project.id}>
                  {project.title}
                </option>
              ))}
            </select>
            {projectsFailed ? (
              <span className="text-xs text-slate-500">
                Project options are unavailable.
              </span>
            ) : null}
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
            Event Type
            <select
              aria-label="Event type filter"
              value={type}
              onChange={(event) =>
                setType(event.target.value as IndependentCalendarType | '')
              }
              className="rounded-lg border border-slate-300 bg-white px-3 py-2.5 dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            >
              <option value="">All Types</option>
              {calendarEventTypes.map((value) => (
                <option key={value} value={value}>
                  {calendarEventLabels[value]}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      {error ? <CalendarError retry={() => void load()} /> : null}
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <CalendarMonthGrid
          month={month}
          timezone={timezone}
          events={events ?? []}
          loading={!events && !error}
          onEvent={(event) => setSelected(event as IndependentCalendarEvent)}
          onDay={openCreate}
        />
        <CalendarAgenda
          events={upcoming}
          timezone={timezone}
          onEvent={(event) => setSelected(event as IndependentCalendarEvent)}
        />
      </div>
      {!error && events?.length === 0 ? (
        <p className="text-center text-sm text-slate-500 dark:text-slate-400">
          No events this month.
        </p>
      ) : null}
      <IndependentEventForm
        isOpen={formOpen}
        event={editing}
        initialDate={draftDate}
        timezone={timezone}
        projects={projects}
        projectsDisabled={projectsFailed}
        onClose={() => setFormOpen(false)}
        onSaved={async (message) => {
          setFormOpen(false);
          setEditing(null);
          setNotice(message);
          await load();
        }}
        onStale={async () => {
          setFormOpen(false);
          setNotice('This event is no longer available.');
          await load();
        }}
      />
      <IndependentEventDetails
        event={selected}
        timezone={timezone}
        onClose={() => setSelected(null)}
        onEdit={(event) => {
          setSelected(null);
          setEditing(event);
          setDraftDate('');
          setFormOpen(true);
        }}
        onDelete={(event) => {
          setSelected(null);
          setDeleting(event);
        }}
      />
      <IndependentDeleteModal
        event={deleting}
        onClose={() => setDeleting(null)}
        onDeleted={async () => {
          setDeleting(null);
          setNotice('Event deleted.');
          await load();
        }}
        onStale={async () => {
          setDeleting(null);
          setNotice('This event is no longer available.');
          await load();
        }}
      />
    </div>
  );
};

const Field = ({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) => (
  <label className="grid gap-1 text-sm font-medium text-slate-700 dark:text-slate-200">
    <span>{label}</span>
    {children}
    {error ? (
      <span role="alert" className="text-xs text-red-700 dark:text-red-300">
        {error}
      </span>
    ) : null}
  </label>
);

const IndependentEventForm = ({
  isOpen,
  event,
  initialDate,
  timezone,
  projects,
  projectsDisabled,
  onClose,
  onSaved,
  onStale,
}: {
  isOpen: boolean;
  event: IndependentCalendarEvent | null;
  initialDate: string;
  timezone: string;
  projects: IndependentProjectListItem[];
  projectsDisabled: boolean;
  onClose: () => void;
  onSaved: (message: string) => Promise<void>;
  onStale: () => Promise<void>;
}) => {
  const [form, setForm] = useState<FormValue>(blankForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    setErrors({});
    setForm(
      event
        ? {
            title: event.title,
            type: event.type,
            project_id: event.project ? String(event.project.id) : '',
            starts_at: calendarDateTimeInput(event.starts_at, timezone),
            ends_at: event.ends_at
              ? calendarDateTimeInput(event.ends_at, timezone)
              : '',
            description: event.description ?? '',
          }
        : blankForm(initialDate),
    );
  }, [event, initialDate, isOpen, timezone]);
  const submit = async (nativeEvent: FormEvent) => {
    nativeEvent.preventDefault();
    const start = calendarLocalToIso(form.starts_at, timezone);
    const end = form.ends_at
      ? calendarLocalToIso(form.ends_at, timezone)
      : null;
    const next: Record<string, string> = {};
    if (!form.title.trim()) next.title = 'Title is required.';
    if (!start) next.starts_at = 'Enter a valid time in the Calendar timezone.';
    if (form.ends_at && !end)
      next.ends_at = 'Enter a valid end time in the Calendar timezone.';
    if (start && end && new Date(end) < new Date(start))
      next.ends_at = 'End must be on or after start.';
    if (Object.keys(next).length) {
      setErrors(next);
      return;
    }
    const input: IndependentCalendarCreateInput = {
      title: form.title.trim(),
      type: form.type,
      project_id: form.project_id ? Number(form.project_id) : null,
      starts_at: start!,
      ends_at: end,
      description: form.description.trim() || null,
    };
    setSaving(true);
    setErrors({});
    try {
      if (event) await updateIndependentCalendarEvent(event.id, input);
      else await createIndependentCalendarEvent(input);
      await onSaved(
        event ? 'Event updated successfully.' : 'Event created successfully.',
      );
    } catch (requestError) {
      if (requestError instanceof OfficeApiError && requestError.status === 404)
        await onStale();
      else
        setErrors(
          fieldError(requestError) ?? { form: 'Unable to save event.' },
        );
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      isOpen={isOpen}
      onClose={() => !saving && onClose()}
      title={event ? 'Edit Event' : 'Create Event'}
      description={`Times are entered in ${timezone}.`}
    >
      <form noValidate className="space-y-4" onSubmit={submit}>
        <Field label="Event Title" error={errors.title}>
          <input
            aria-label="Event Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="input"
          />
        </Field>
        <Field label="Event Type" error={errors.type}>
          <select
            aria-label="Event Type"
            value={form.type}
            onChange={(e) =>
              setForm({
                ...form,
                type: e.target.value as IndependentCalendarType,
              })
            }
            className="input"
          >
            {calendarEventTypes.map((value) => (
              <option key={value} value={value}>
                {calendarEventLabels[value]}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Project (optional)" error={errors.project_id}>
          <select
            aria-label="Event Project"
            disabled={projectsDisabled}
            value={form.project_id}
            onChange={(e) => setForm({ ...form, project_id: e.target.value })}
            className="input disabled:opacity-60"
          >
            <option value="">No Project</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.title}
              </option>
            ))}
          </select>
          {projectsDisabled ? (
            <span className="text-xs text-slate-500">
              Project options are unavailable.
            </span>
          ) : null}
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Start" error={errors.starts_at}>
            <input
              aria-label="Start"
              type="datetime-local"
              value={form.starts_at}
              onChange={(e) => setForm({ ...form, starts_at: e.target.value })}
              className="input"
            />
          </Field>
          <Field label="End (optional)" error={errors.ends_at}>
            <input
              aria-label="End"
              type="datetime-local"
              value={form.ends_at}
              onChange={(e) => setForm({ ...form, ends_at: e.target.value })}
              className="input"
            />
          </Field>
        </div>
        <Field label="Description (optional)" error={errors.description}>
          <textarea
            aria-label="Description"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            rows={3}
            className="input"
          />
        </Field>
        {errors.form ? (
          <p role="alert" className="text-sm text-red-700 dark:text-red-300">
            {errors.form}
          </p>
        ) : null}
        <div className="flex justify-end gap-3">
          <Button
            type="button"
            variant="outline"
            disabled={saving}
            onClick={onClose}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={saving}>
            {saving ? 'Saving…' : event ? 'Save Changes' : 'Create Event'}
          </Button>
        </div>
      </form>
    </Modal>
  );
};

const IndependentEventDetails = ({
  event,
  timezone,
  onClose,
  onEdit,
  onDelete,
}: {
  event: IndependentCalendarEvent | null;
  timezone: string;
  onClose: () => void;
  onEdit: (event: IndependentCalendarEvent) => void;
  onDelete: (event: IndependentCalendarEvent) => void;
}) => (
  <Modal
    isOpen={Boolean(event)}
    onClose={onClose}
    title="Event Details"
    description={event ? calendarEventLabels[event.type] : undefined}
  >
    {event ? (
      <div className="space-y-4">
        <div>
          <h3 className="text-xl font-bold text-[#14213d] dark:text-white">
            {event.title}
          </h3>
          <span
            className={`mt-2 inline-flex rounded-full px-2.5 py-1 text-xs font-semibold ${calendarEventTone[event.type]}`}
          >
            {calendarEventLabels[event.type]}
          </span>
        </div>
        <dl className="grid gap-3 text-sm">
          <Data
            label="Date"
            value={formatCalendarDate(event.starts_at, timezone)}
          />
          <Data
            label="Start Time"
            value={formatCalendarTime(event.starts_at, timezone)}
          />
          <Data
            label="End Time"
            value={
              event.ends_at && event.ends_at !== event.starts_at
                ? formatCalendarTime(event.ends_at, timezone)
                : 'Not set'
            }
          />
          <Data label="Description" value={event.description || 'Not set'} />
          <Data label="Timezone" value={timezone} />
        </dl>
        {event.project ? (
          <Link
            to={`/engineer/independent/projects/${event.project.id}`}
            className="inline-flex text-sm font-semibold text-[#b4872c]"
          >
            Open Project: {event.project.title}
          </Link>
        ) : null}
        <div className="flex justify-end gap-3 border-t border-slate-200 pt-4 dark:border-slate-700">
          <Button variant="outline" onClick={() => onEdit(event)}>
            Edit
          </Button>
          <Button variant="danger" onClick={() => onDelete(event)}>
            Delete Event
          </Button>
        </div>
      </div>
    ) : null}
  </Modal>
);
const Data = ({ label, value }: { label: string; value: string }) => (
  <div>
    <dt className="text-xs font-semibold uppercase tracking-wide text-slate-500">
      {label}
    </dt>
    <dd className="mt-1 text-slate-700 dark:text-slate-200">{value}</dd>
  </div>
);
const IndependentDeleteModal = ({
  event,
  onClose,
  onDeleted,
  onStale,
}: {
  event: IndependentCalendarEvent | null;
  onClose: () => void;
  onDeleted: () => Promise<void>;
  onStale: () => Promise<void>;
}) => {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const remove = async () => {
    if (!event) return;
    setSaving(true);
    setError('');
    try {
      await deleteIndependentCalendarEvent(event.id);
      await onDeleted();
    } catch (requestError) {
      if (requestError instanceof OfficeApiError && requestError.status === 404)
        await onStale();
      else setError('Unable to delete event.');
    } finally {
      setSaving(false);
    }
  };
  return (
    <Modal
      isOpen={Boolean(event)}
      onClose={() => !saving && onClose()}
      title="Delete event?"
      description={
        event
          ? `“${event.title}” will be permanently removed. This cannot be undone.`
          : undefined
      }
    >
      {error ? (
        <p role="alert" className="mb-4 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      ) : null}
      <div className="flex justify-end gap-3">
        <Button variant="outline" disabled={saving} onClick={onClose}>
          Cancel
        </Button>
        <Button
          variant="danger"
          disabled={saving}
          onClick={() => void remove()}
        >
          {saving ? 'Deleting…' : 'Delete Event'}
        </Button>
      </div>
    </Modal>
  );
};
const CalendarError = ({ retry }: { retry: () => void }) => (
  <div
    role="alert"
    className="rounded-xl border border-red-200 bg-red-50 p-4 text-red-800 dark:border-red-900 dark:bg-red-950/40 dark:text-red-100"
  >
    <p className="font-semibold">Unable to load calendar.</p>
    <Button size="sm" variant="outline" className="mt-3" onClick={retry}>
      Retry
    </Button>
  </div>
);
