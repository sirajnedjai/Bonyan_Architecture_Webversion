import { describe, expect, it } from 'vitest';
import { calendarDateTimeInput, calendarLocalToIso } from './calendar-dates';

describe('office calendar timezone helpers', () => {
  it('converts Africa/Algiers local time to an unambiguous instant and roundtrips without drift', () => {
    const instant = calendarLocalToIso('2026-09-10T10:00', 'Africa/Algiers');
    expect(instant).toBe('2026-09-10T09:00:00+00:00');
    expect(calendarDateTimeInput(instant!, 'Africa/Algiers')).toBe(
      '2026-09-10T10:00',
    );
    expect(
      calendarLocalToIso(
        calendarDateTimeInput(instant!, 'Africa/Algiers'),
        'Africa/Algiers',
      ),
    ).toBe(instant);
  });

  it('keeps UTC Office local values in UTC', () => {
    expect(calendarLocalToIso('2026-09-10T10:00', 'UTC')).toBe(
      '2026-09-10T10:00:00+00:00',
    );
  });
});
