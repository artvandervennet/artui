/**
 * The calendar inside `<artui-datepicker>`'s shadow root: a modal `<dialog>`
 * labelled by its month heading, with previous/next/close buttons, a
 * `role="grid"` of days with one roving tab stop, and a live region that
 * announces the month. It does not know about the date input: the element
 * describes what to show through `CalendarHost` and hears which day was picked.
 */

import { createElement, setAttribute } from '../../lib/dom';
import { emulateLightDismiss } from '../../lib/light-dismiss';
import { createLiveRegion } from '../../lib/live-region';
import {
  formatDay,
  formatMonth,
  getDayInMonth,
  getKeyTarget,
  getMonthGrid,
  getWeekdays,
  isSameDay,
  parseIsoDate,
  startOfMonth,
  toIsoDate,
} from './datepicker-dates';

import type { LiveRegion } from '../../lib/live-region';
import type { CalendarDay, Weekday } from './datepicker-dates';

export interface CalendarState {
  locale: string;
  weekStart: Weekday;
  selected: Date | null;
  isDisabled(date: Date): boolean;
}

export interface CalendarHost {
  getState(): CalendarState;
  /** Called before a month is drawn with its first and last visible day. */
  onMonthShown(first: Date, last: Date): void;
  onPick(date: Date): void;
}

// Ids only have to be unique inside the shadow root that holds the calendar.
const HEADING_ID = 'heading';

const SELECT_KEYS = ['Enter', ' '];

export class DatepickerCalendar {
  readonly dialog = createElement('dialog', { part: 'dialog', 'aria-labelledby': HEADING_ID, closedby: 'any' });
  readonly #host: CalendarHost;
  readonly #liveRegion: LiveRegion;
  readonly #heading = createElement('h2', { id: HEADING_ID, part: 'heading' });
  readonly #previousButton = createButton('nav-button', '‹');
  readonly #nextButton = createButton('nav-button', '›');
  readonly #closeButton = createButton('close-button', '✕');
  readonly #weekdays = createElement('tr');
  readonly #days = createElement('tbody');
  #month = startOfMonth(new Date());
  #focused = new Date();
  #weekStart: Weekday | null = null;
  #locale: string | null = null;

  constructor(host: CalendarHost) {
    this.#host = host;
    this.#closeButton.setAttribute('aria-label', 'Close');

    const header = createElement('div', { part: 'header' });
    header.append(this.#previousButton, this.#heading, this.#nextButton, this.#closeButton);

    const grid = createElement('table', { role: 'grid', part: 'grid', 'aria-labelledby': HEADING_ID });
    const head = createElement('thead');
    head.append(this.#weekdays);
    grid.append(head, this.#days);

    this.dialog.append(header, grid);
    this.#liveRegion = createLiveRegion(this.dialog);
  }

  get isOpen(): boolean {
    return this.dialog.open;
  }

  /** Opens on the month of `date`, focuses the first control and says what is selected. */
  open(date: Date): void {
    this.#showMonth(date);
    this.dialog.showModal();
    // Browsers differ on which control showModal() focuses without autofocus.
    this.#previousButton.focus();

    const { locale, selected } = this.#host.getState();
    this.#liveRegion.announce(selected ? `${formatDay(selected, locale)} selected` : 'No date selected');
  }

  close(): void {
    this.dialog.close();
  }

  /**
   * Re-reads the state (selection, disabled days). The month is only drawn
   * again when the first day of the week changed, since that moves every column.
   */
  refresh(): void {
    const state = this.#host.getState();
    if (state.weekStart === this.#weekStart && state.locale === this.#locale) {
      this.#syncDays(state);
      return;
    }
    // Drawing replaces the day cells, which drops focus from the one that had it.
    const hadDayFocus = this.#days.contains((this.dialog.getRootNode() as Document | ShadowRoot).activeElement);
    this.#showMonth(this.#focused);
    if (hadDayFocus) this.#focusDay(this.#focused);
  }

  listen(signal: AbortSignal): void {
    this.#previousButton.addEventListener('click', () => this.#moveMonth(-1), { signal });
    this.#nextButton.addEventListener('click', () => this.#moveMonth(1), { signal });
    this.#closeButton.addEventListener('click', () => this.close(), { signal });
    this.#days.addEventListener('click', (event) => this.#handleDayClick(event), { signal });
    this.#days.addEventListener('keydown', (event) => this.#handleDayKeydown(event), { signal });
    this.#days.addEventListener('focusin', (event) => this.#handleDayFocus(event), { signal });
    emulateLightDismiss(this.dialog, signal);
  }

  #showMonth(focus: Date): void {
    this.#month = startOfMonth(focus);
    this.#focused = focus;

    const { locale, weekStart } = this.#host.getState();
    this.#weekStart = weekStart;
    this.#locale = locale;
    const weeks = getMonthGrid(this.#month, weekStart);
    const days = weeks.flat();
    const first = days[0];
    const last = days[days.length - 1];
    if (first && last) this.#host.onMonthShown(first.date, last.date);

    this.#heading.textContent = formatMonth(this.#month, locale);
    this.#previousButton.setAttribute(
      'aria-label',
      `Previous month, ${formatMonth(getDayInMonth(this.#month, -1, 1), locale)}`,
    );
    this.#nextButton.setAttribute(
      'aria-label',
      `Next month, ${formatMonth(getDayInMonth(this.#month, 1, 1), locale)}`,
    );
    this.#weekdays.replaceChildren(...getWeekdays(weekStart).map((day) => createWeekdayHeader(day, locale)));
    this.#days.replaceChildren(...weeks.map((week) => createWeekRow(week, locale)));
    this.#syncDays(this.#host.getState());
  }

  #syncDays({ selected, isDisabled }: CalendarState): void {
    const today = new Date();
    for (const cell of this.#days.querySelectorAll<HTMLElement>('[data-date]')) {
      const date = getCellDate(cell);
      if (!date) continue;
      const isSelected = selected !== null && isSameDay(date, selected);
      const isToday = isSameDay(date, today);
      const isUnavailable = isDisabled(date);

      setAttribute(cell, 'tabindex', isSameDay(date, this.#focused) ? '0' : '-1');
      setAttribute(cell, 'aria-selected', String(isSelected));
      setAttribute(cell, 'aria-current', isToday && 'date');
      setAttribute(cell, 'aria-disabled', isUnavailable && 'true');
      setAttribute(cell, 'part', getDayParts(cell, isSelected, isToday, isUnavailable));
    }
  }

  #moveMonth(step: number): void {
    this.#changeMonth(getDayInMonth(this.#month, step, this.#focused.getDate()));
  }

  #changeMonth(focus: Date): void {
    this.#showMonth(focus);
    this.#liveRegion.announce(formatMonth(this.#month, this.#host.getState().locale));
  }

  #moveFocus(date: Date): void {
    const isOtherMonth =
      date.getMonth() !== this.#month.getMonth() || date.getFullYear() !== this.#month.getFullYear();
    if (isOtherMonth) {
      this.#changeMonth(date);
    } else {
      this.#focused = date;
      this.refresh();
    }
    this.#focusDay(date);
  }

  #focusDay(date: Date): void {
    this.#days.querySelector<HTMLElement>(`[data-date="${toIsoDate(date)}"]`)?.focus();
  }

  #pick(date: Date): void {
    if (this.#host.getState().isDisabled(date)) return;
    this.#host.onPick(date);
  }

  #handleDayClick(event: MouseEvent): void {
    const date = getCellDate(getDayCell(event.target));
    if (date) this.#pick(date);
  }

  #handleDayKeydown(event: KeyboardEvent): void {
    const date = getCellDate(getDayCell(event.target));
    if (!date) return;

    if (SELECT_KEYS.includes(event.key)) {
      event.preventDefault();
      this.#pick(date);
      return;
    }

    const target = getKeyTarget(event.key, date, this.#month);
    if (!target) return;
    event.preventDefault();
    this.#moveFocus(target);
  }

  // Keeps the tab stop on the day that has focus, also after a pointer click.
  #handleDayFocus(event: FocusEvent): void {
    const date = getCellDate(getDayCell(event.target));
    if (!date || isSameDay(date, this.#focused)) return;
    this.#focused = date;
    this.refresh();
  }
}

function createButton(part: string, symbol: string): HTMLButtonElement {
  const button = createElement('button', { type: 'button', part });
  button.append(createElement('span', { 'aria-hidden': 'true' }, symbol));
  return button;
}

// The short name is what fits; the full name is what a screen reader says for
// the column. `abbr` goes the other way and is read unreliably.
function createWeekdayHeader(day: Date, locale: string): HTMLTableCellElement {
  const header = createElement('th', { scope: 'col', part: 'weekday' });
  header.append(
    createElement('span', { 'aria-hidden': 'true' }, new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(day)),
    createElement('span', { part: 'visually-hidden' }, new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(day)),
  );
  return header;
}

function createWeekRow(week: CalendarDay[], locale: string): HTMLTableRowElement {
  const row = createElement('tr');
  row.append(...week.map((day) => createDayCell(day, locale)));
  return row;
}

// The cell itself is the focusable gridcell, with no button inside, as in the
// APG date picker dialog: screen readers then pass arrow keys to the grid.
function createDayCell({ date, isOutside }: CalendarDay, locale: string): HTMLTableCellElement {
  const cell = createElement(
    'td',
    { role: 'gridcell', 'data-date': toIsoDate(date), 'aria-label': formatDay(date, locale) },
    String(date.getDate()),
  );
  if (isOutside) cell.dataset.outside = '';
  return cell;
}

function getDayParts(cell: HTMLElement, isSelected: boolean, isToday: boolean, isDisabled: boolean): string {
  return [
    'day',
    isSelected && 'selected',
    isToday && 'today',
    isDisabled && 'disabled',
    cell.dataset.outside !== undefined && 'outside',
  ]
    .filter(Boolean)
    .join(' ');
}

function getDayCell(target: EventTarget | null): HTMLElement | null {
  return target instanceof Element ? target.closest<HTMLElement>('[data-date]') : null;
}

function getCellDate(cell: HTMLElement | null): Date | null {
  return parseIsoDate(cell?.dataset.date);
}
