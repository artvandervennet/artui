import { describe, expect, it, onTestFinished } from 'vitest';

import {
  getMonthGrid,
  getWeekdays,
  getWeekStartDay,
  listDisabledDates,
  parseWeekStart,
  toIsoDate,
} from '../../components/datepicker/datepicker-dates';

const isSunday = (date: Date): boolean => date.getDay() === 0;

describe('listDisabledDates', () => {
  it('lists the rejected days of the range as space-separated ISO dates', () => {
    const disabled = listDisabledDates({ start: '2026-12-01', end: '2026-12-14' }, isSunday);

    expect(disabled).toBe('2026-12-06 2026-12-13');
  });

  it('includes the first and the last day of the range', () => {
    const disabled = listDisabledDates({ start: '2026-12-06', end: '2026-12-13' }, isSunday);

    expect(disabled).toBe('2026-12-06 2026-12-13');
  });

  it('keeps every day of a range that crosses a daylight saving change', () => {
    const disabled = listDisabledDates({ start: '2026-03-28', end: '2026-03-30' }, () => true);

    expect(disabled).toBe('2026-03-28 2026-03-29 2026-03-30');
  });

  it('returns nothing for a range that is not a date', () => {
    const disabled = listDisabledDates({ start: 'soon', end: '2026-12-13' }, () => true);

    expect(disabled).toBe('');
  });
});

describe('getWeekStartDay', () => {
  it('returns Saturday for a Saturday-start locale', () => {
    expect(getWeekStartDay('ar-EG')).toBe(6);
  });

  it('returns Sunday for a Sunday-start locale', () => {
    expect(getWeekStartDay('en-US')).toBe(0);
  });

  it('returns Monday for a Monday-start locale', () => {
    expect(getWeekStartDay('nl-BE')).toBe(1);
  });

  it('reads the older weekInfo property where getWeekInfo() is missing', () => {
    withWeekInfo({ weekInfo: { firstDay: 7 } });

    expect(getWeekStartDay('nl-BE')).toBe(0);
  });

  it('falls back to Monday where the browser has no week info', () => {
    withWeekInfo({});

    expect(getWeekStartDay('en-US')).toBe(1);
  });
});

describe('parseWeekStart', () => {
  it('reads a lowercase day name as its getDay() number', () => {
    expect(parseWeekStart('saturday')).toBe(6);
  });

  it('returns null for a name that is not lowercase', () => {
    expect(parseWeekStart('Saturday')).toBeNull();
  });
});

describe('getWeekdays', () => {
  it('starts the week on the given day', () => {
    expect(getWeekdays(4).map((day) => day.getDay())).toEqual([4, 5, 6, 0, 1, 2, 3]);
  });
});

describe('getMonthGrid', () => {
  it('starts the first row on the given day', () => {
    const [firstWeek] = getMonthGrid(new Date(2026, 2, 1), 6);

    expect(firstWeek?.[0] && toIsoDate(firstWeek[0].date)).toBe('2026-02-28');
  });

  it('ends the last row on the day before the given day', () => {
    const weeks = getMonthGrid(new Date(2026, 2, 1), 6);
    const lastWeek = weeks[weeks.length - 1];

    expect(lastWeek?.[6] && toIsoDate(lastWeek[6].date)).toBe('2026-04-03');
  });
});

type WeekInfoSource = { getWeekInfo?: unknown; weekInfo?: unknown };

/** Replaces both week-info APIs on Intl.Locale for one test: runtimes ship one, the other or neither. */
function withWeekInfo(replacement: WeekInfoSource): void {
  const prototype = Intl.Locale.prototype as WeekInfoSource;
  const descriptors = {
    getWeekInfo: Object.getOwnPropertyDescriptor(prototype, 'getWeekInfo'),
    weekInfo: Object.getOwnPropertyDescriptor(prototype, 'weekInfo'),
  };
  delete prototype.getWeekInfo;
  delete prototype.weekInfo;
  Object.assign(prototype, replacement);
  onTestFinished(() => {
    delete prototype.getWeekInfo;
    delete prototype.weekInfo;
    if (descriptors.getWeekInfo) Object.defineProperty(prototype, 'getWeekInfo', descriptors.getWeekInfo);
    if (descriptors.weekInfo) Object.defineProperty(prototype, 'weekInfo', descriptors.weekInfo);
  });
}
