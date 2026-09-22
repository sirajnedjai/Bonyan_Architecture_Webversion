export type CalendarDateParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

const parts = (
  date: Date,
  timeZone: string,
  options: Intl.DateTimeFormatOptions,
): Record<string, string> =>
  Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone, hourCycle: 'h23', ...options })
      .formatToParts(date)
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  );

export const calendarDateParts = (
  date: Date,
  timeZone: string,
): CalendarDateParts => {
  const value = parts(date, timeZone, {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  return {
    year: Number(value.year),
    month: Number(value.month),
    day: Number(value.day),
    hour: Number(value.hour),
    minute: Number(value.minute),
    second: Number(value.second),
  };
};
const pad = (value: number) => String(value).padStart(2, '0');
export const calendarDateInput = (date: Date, timeZone: string) => {
  const value = calendarDateParts(date, timeZone);
  return `${value.year}-${pad(value.month)}-${pad(value.day)}`;
};
export const calendarDateTimeInput = (value: string, timeZone: string) => {
  const date = calendarDateParts(new Date(value), timeZone);
  return `${date.year}-${pad(date.month)}-${pad(date.day)}T${pad(date.hour)}:${pad(date.minute)}`;
};
export const formatCalendarDate = (value: string | Date, timeZone: string) =>
  new Intl.DateTimeFormat(undefined, { timeZone, dateStyle: 'medium' }).format(
    new Date(value),
  );
export const formatCalendarTime = (value: string | Date, timeZone: string) =>
  new Intl.DateTimeFormat(undefined, { timeZone, timeStyle: 'short' }).format(
    new Date(value),
  );
export const formatCalendarMonth = (
  year: number,
  month: number,
  timeZone: string,
) =>
  new Intl.DateTimeFormat(undefined, {
    timeZone,
    month: 'long',
    year: 'numeric',
  }).format(new Date(Date.UTC(year, month - 1, 15, 12)));
const offsetAt = (date: Date, timeZone: string) => {
  const name =
    parts(date, timeZone, { timeZoneName: 'longOffset' }).timeZoneName || 'GMT';
  const match = name.match(/^GMT([+-])(\d{2}):(\d{2})$/);
  return match
    ? (match[1] === '+' ? 1 : -1) *
        (Number(match[2]) * 60 + Number(match[3])) *
        60_000
    : 0;
};
const asOffsetAwareUtcIso = (date: Date) =>
  date.toISOString().replace(/\.\d{3}Z$/, '+00:00');
export const calendarLocalToIso = (
  value: string,
  timeZone: string,
): string | null => {
  const match = value.match(
    /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/,
  );
  if (!match) return null;
  const [, y, m, d, h, min, s = '0'] = match;
  const target = Date.UTC(
    Number(y),
    Number(m) - 1,
    Number(d),
    Number(h),
    Number(min),
    Number(s),
  );
  let instant = target - offsetAt(new Date(target), timeZone);
  for (let index = 0; index < 3; index += 1)
    instant = target - offsetAt(new Date(instant), timeZone);
  const result = new Date(instant);
  const check = calendarDateParts(result, timeZone);
  if (
    check.year !== Number(y) ||
    check.month !== Number(m) ||
    check.day !== Number(d) ||
    check.hour !== Number(h) ||
    check.minute !== Number(min)
  )
    return null;
  return asOffsetAwareUtcIso(result);
};
export const visibleMonthGrid = (year: number, month: number) => {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const mondayOffset = (first.getUTCDay() + 6) % 7;
  const start = new Date(Date.UTC(year, month - 1, 1 - mondayOffset));
  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() + index);
    return {
      year: date.getUTCFullYear(),
      month: date.getUTCMonth() + 1,
      day: date.getUTCDate(),
    };
  });
};
export const rangeForMonthGrid = (
  year: number,
  month: number,
  timeZone: string,
) => {
  const days = visibleMonthGrid(year, month);
  const first = days[0];
  const last = days.at(-1)!;
  return {
    from: calendarLocalToIso(
      `${first.year}-${pad(first.month)}-${pad(first.day)}T00:00:00`,
      timeZone,
    ),
    to: calendarLocalToIso(
      `${last.year}-${pad(last.month)}-${pad(last.day)}T23:59:59`,
      timeZone,
    ),
  };
};
