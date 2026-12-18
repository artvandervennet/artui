/**
 * Calendar-day arithmetic for the datepicker. Every `Date` here is a local
 * calendar day at midnight; ISO strings are the `YYYY-MM-DD` form a date
 * input uses for its value, min and max.
 */

const MS_PER_DAY = 86_400_000;

/** The days of the week in `Date#getDay()` order, as `week-start` names them. */
export const WEEKDAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'] as const;

/** A day of the week by name, the value `week-start` takes. */
export type WeekdayName = (typeof WEEKDAY_NAMES)[number];

/** A day of the week as `Date#getDay()` numbers it: 0 is Sunday. */
export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export interface CalendarDay {
  date: Date;
  /** The day belongs to the month before or after the one shown. */
  isOutside: boolean;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

const DAY_STEPS: Readonly<Record<string, number>> = {
  ArrowLeft: -1,
  ArrowRight: 1,
  ArrowUp: -7,
  ArrowDown: 7,
};

const MONTH_STEPS: Readonly<Record<string, number>> = { PageUp: -1, PageDown: 1 };

const DAYS_PER_WEEK = 7;

// 4 January 2026 is a Sunday, so day n of that week has getDay() === n.
const SUNDAY = new Date(2026, 0, 4);

export function toIsoDate(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Reads `YYYY-MM-DD` as a local day, or returns null for anything else.
 * `new Date('2026-05-15')` would read it as UTC midnight, which is the
 * previous day west of Greenwich.
 */
export function parseIsoDate(value: string | null | undefined): Date | null {
  const match = ISO_DATE.exec(value ?? '');
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]) - 1;
  const day = Number(match[3]);
  const date = new Date(year, month, day);
  return date.getMonth() === month && date.getDate() === day ? date : null;
}

export function isSameDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0);
}

export function addDays(date: Date, amount: number): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
}

/**
 * The ISO dates between `start` and `end` (both included) that `isDateDisabled`
 * rejects, space-separated: the format of the element's `disabled-dates`.
 */
export function listDisabledDates(
  { start, end }: { start: string; end: string },
  isDateDisabled: (date: Date) => boolean,
): string {
  const first = parseIsoDate(start);
  const last = parseIsoDate(end);
  if (!first || !last) return '';

  // Rounded, because a daylight saving change makes one day 23 or 25 hours long.
  const dayCount = Math.round((last.getTime() - first.getTime()) / MS_PER_DAY) + 1;
  return Array.from({ length: dayCount }, (_, index) => addDays(first, index))
    .filter((date) => isDateDisabled(date))
    .map(toIsoDate)
    .join(' ');
}


/**
 * Day `day` of the month `amount` months after `month`, clamped to that
 * month's last day: 31 January plus one month is 28 February, not 3 March.
 */
export function getDayInMonth(month: Date, amount: number, day: number): Date {
  const target = new Date(month.getFullYear(), month.getMonth() + amount, 1);
  return new Date(target.getFullYear(), target.getMonth(), Math.min(day, endOfMonth(target).getDate()));
}

/**
 * The day keyboard key `key` moves to from `focused`, with `month` the month
 * on screen, or null when the key does not navigate. Arrows move a day or a
 * week, PageUp/PageDown a month, Home/End to the first/last day of the month.
 */
export function getKeyTarget(key: string, focused: Date, month: Date): Date | null {
  const dayStep = DAY_STEPS[key];
  if (dayStep !== undefined) return addDays(focused, dayStep);

  const monthStep = MONTH_STEPS[key];
  if (monthStep !== undefined) return getDayInMonth(month, monthStep, focused.getDate());

  if (key === 'Home') return startOfMonth(month);
  if (key === 'End') return endOfMonth(month);
  return null;
}

/** Whole weeks covering `month`, padded with days of the months around it. */
export function getMonthGrid(month: Date, weekStart: Weekday): CalendarDay[][] {
  const first = startOfMonth(month);
  const leading = (first.getDay() - weekStart + DAYS_PER_WEEK) % DAYS_PER_WEEK;
  const shown = leading + endOfMonth(month).getDate();
  const dayCount = Math.ceil(shown / DAYS_PER_WEEK) * DAYS_PER_WEEK;

  const days = Array.from({ length: dayCount }, (_, index) => {
    const date = addDays(first, index - leading);
    return { date, isOutside: date.getMonth() !== first.getMonth() };
  });
  return Array.from({ length: dayCount / DAYS_PER_WEEK }, (_, week) =>
    days.slice(week * DAYS_PER_WEEK, (week + 1) * DAYS_PER_WEEK),
  );
}

type WeekInfo = { firstDay?: number };

/** The first day of the week in `locale`, or Monday where the browser can't say. */
export function getWeekStartDay(locale: string): Weekday {
  try {
    // Older Safari and Node 22 have the `weekInfo` property and not yet the method that replaced it.
    const intlLocale = new Intl.Locale(locale) as { getWeekInfo?: () => WeekInfo; weekInfo?: WeekInfo };
    const info = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo;
    // Intl numbers the days 1 to 7 from Monday, so Sunday's 7 becomes getDay()'s 0.
    return info?.firstDay === undefined ? 1 : ((info.firstDay % DAYS_PER_WEEK) as Weekday);
  } catch {
    return 1;
  }
}

/** The day a `week-start` value names, or null when it names none. */
export function parseWeekStart(value: string | null): Weekday | null {
  const index = WEEKDAY_NAMES.indexOf(value as WeekdayName);
  return index === -1 ? null : (index as Weekday);
}

/** The days of one week, starting at `weekStart`, as dates. */
export function getWeekdays(weekStart: Weekday): Date[] {
  return Array.from({ length: DAYS_PER_WEEK }, (_, index) => addDays(SUNDAY, weekStart + index));
}

export function isValidLocale(locale: string): boolean {
  try {
    new Intl.Locale(locale);
    return true;
  } catch {
    return false;
  }
}

/** `requested` when it is a valid BCP-47 tag, otherwise the browser's language. */
export function resolveLocale(requested: string | null): string {
  if (requested !== null && isValidLocale(requested)) return requested;
  return isValidLocale(navigator.language) ? navigator.language : 'en';
}

/** "May 15, 2026" in en-US, "15 mei 2026" in nl-BE. */
export function formatDay(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric' }).format(date);
}

/** "May 2026" in en-US, "mei 2026" in nl-BE. */
export function formatMonth(date: Date, locale: string): string {
  return new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric' }).format(date);
}
