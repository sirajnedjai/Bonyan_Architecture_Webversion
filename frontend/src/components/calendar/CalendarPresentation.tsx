import {
  calendarDateInput,
  calendarLocalToIso,
  formatCalendarDate,
  formatCalendarTime,
  visibleMonthGrid,
} from '@/lib/calendar-dates';
import {
  calendarEventLabels,
  calendarEventTone,
  type CalendarEventType,
} from '@/lib/calendar-types';

export type CalendarPresentationEvent = {
  id: number;
  title: string;
  type: CalendarEventType;
  starts_at: string;
  ends_at: string | null;
  project: { id: number; title: string } | null;
};

export const CalendarMonthGrid = <T extends CalendarPresentationEvent>({
  month,
  timezone,
  events,
  loading,
  onEvent,
  onDay,
}: {
  month: { year: number; month: number };
  timezone: string;
  events: T[];
  loading: boolean;
  onEvent: (event: T) => void;
  onDay: (date: string) => void;
}) => {
  const days = visibleMonthGrid(month.year, month.month);
  const today = calendarDateInput(new Date(), timezone);
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
      <div className="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800">
        {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day) => (
          <div key={day} className="p-3">
            {day}
          </div>
        ))}
      </div>
      {loading ? (
        <div
          aria-busy="true"
          aria-label="Loading calendar"
          className="h-[560px] animate-pulse bg-slate-100 dark:bg-slate-800"
        />
      ) : (
        <div className="grid grid-cols-7">
          {days.map((day) => {
            const date = `${day.year}-${String(day.month).padStart(2, '0')}-${String(day.day).padStart(2, '0')}`;
            const start = calendarLocalToIso(`${date}T00:00:00`, timezone);
            const end = calendarLocalToIso(`${date}T23:59:59`, timezone);
            const matches = events.filter(
              (event) =>
                start &&
                end &&
                new Date(event.starts_at) <= new Date(end) &&
                new Date(event.ends_at ?? event.starts_at) >= new Date(start),
            );
            const inMonth = day.month === month.month;
            return (
              <div
                key={date}
                className={`min-h-24 border-b border-r border-slate-100 p-1.5 dark:border-slate-800 ${inMonth ? '' : 'bg-slate-50/70 text-slate-400 dark:bg-slate-950/30'} ${date === today ? 'ring-2 ring-inset ring-[#b4872c]' : ''}`}
              >
                <button
                  type="button"
                  aria-label={`Add event on ${date}`}
                  onClick={() => onDay(date)}
                  className="grid h-7 w-7 place-items-center rounded-full text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  {day.day}
                </button>
                <div className="mt-1 space-y-1">
                  {matches.slice(0, 2).map((event) => (
                    <button
                      type="button"
                      key={event.id}
                      onClick={() => onEvent(event)}
                      className={`hidden w-full truncate rounded px-1.5 py-1 text-left text-[11px] font-medium sm:block ${calendarEventTone[event.type]}`}
                      aria-label={`${calendarEventLabels[event.type]}: ${event.title}`}
                    >
                      {event.title}
                    </button>
                  ))}
                  {matches.length ? (
                    <button
                      type="button"
                      onClick={() => onEvent(matches[0])}
                      className="text-xs font-semibold text-[#b4872c] sm:hidden"
                    >
                      {matches.length} event{matches.length === 1 ? '' : 's'}
                    </button>
                  ) : null}
                  {matches.length > 2 ? (
                    <button
                      type="button"
                      onClick={() => onEvent(matches[2])}
                      className="hidden text-xs font-semibold text-slate-500 sm:block"
                    >
                      +{matches.length - 2} more
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const CalendarAgenda = <T extends CalendarPresentationEvent>({
  events,
  timezone,
  onEvent,
}: {
  events: T[];
  timezone: string;
  onEvent: (event: T) => void;
}) => (
  <aside className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
    <h2 className="text-lg font-bold text-[#14213d] dark:text-white">
      Upcoming Events
    </h2>
    {events.length ? (
      <div className="mt-4 space-y-3">
        {events.map((event) => (
          <button
            type="button"
            key={event.id}
            onClick={() => onEvent(event)}
            className="w-full rounded-lg border border-slate-200 p-3 text-left hover:bg-slate-50 dark:border-slate-700 dark:hover:bg-slate-800"
          >
            <p className="font-semibold text-[#14213d] dark:text-white">
              {event.title}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {calendarEventLabels[event.type]} ·{' '}
              {formatCalendarDate(event.starts_at, timezone)} ·{' '}
              {formatCalendarTime(event.starts_at, timezone)}
            </p>
            {event.project ? (
              <p className="mt-1 text-xs text-slate-600 dark:text-slate-300">
                {event.project.title}
              </p>
            ) : null}
          </button>
        ))}
      </div>
    ) : (
      <div className="mt-5 rounded-lg border border-dashed border-slate-300 p-5 text-sm text-slate-600 dark:border-slate-700 dark:text-slate-300">
        <p className="font-semibold">No upcoming events.</p>
      </div>
    )}
  </aside>
);
