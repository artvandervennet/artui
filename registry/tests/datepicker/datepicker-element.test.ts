import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';

import '../../components/datepicker/datepicker-element';
import { flush, mount, withinShadow } from '../helpers';
import { installPlatformShims, pressEscape } from '../platform-shims';

import {
  getCalendarAnnouncer,
  getDay,
  getDialog,
  getErrorAnnouncer,
  getHeading,
  getShadow,
  getTrigger,
} from './datepicker-helpers';

const ERROR = 'data-artui-error';
const TODAY = new Date(2026, 4, 20);

/** A labelled date field with an error message, as a plain-HTML author writes it. */
function field(inputAttributes = 'value="2026-03-15"', hostAttributes = 'locale="en-US"'): string {
  return `<artui-datepicker ${hostAttributes}>
    <label for="dob">Date of birth</label>
    <p data-artui-error-message id="dob-error"></p>
    <input id="dob" type="date" ${inputAttributes} aria-describedby="dob-error">
  </artui-datepicker>`;
}

async function mountField(inputAttributes?: string, hostAttributes?: string): Promise<HTMLElement> {
  return mount(field(inputAttributes, hostAttributes), 'artui-datepicker');
}

async function openCalendar(host: HTMLElement): Promise<void> {
  getTrigger(host).click();
  await flush();
}

function getInput(host: HTMLElement): HTMLInputElement {
  return host.querySelector('input') as HTMLInputElement;
}

function press(target: HTMLElement, key: string): void {
  target.focus();
  target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
}

function getFirstGridDate(host: HTMLElement): string | undefined {
  return withinShadow(host).getAllByRole('gridcell')[0]?.dataset.date;
}

// The visually hidden full day name, which is what a screen reader reads for the column.
function getFullDayName(header: HTMLElement): string {
  return header.querySelector('[part="visually-hidden"]')?.textContent ?? '';
}

function changeValue(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('change', { bubbles: true }));
}

function recordValues(input: HTMLInputElement, type: string): string[] {
  const values: string[] = [];
  input.addEventListener(type, () => values.push(input.value));
  return values;
}

describe('<artui-datepicker>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TODAY);
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  describe('opening and closing', () => {
    it('opens the calendar from the trigger', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getDialog(host).open).toBe(true);
    });

    it('marks the trigger as a collapsed dialog button before it opens', async () => {
      const host = await mountField();

      expect(getTrigger(host)).toHaveAttribute('aria-expanded', 'false');
    });

    it('tells the trigger opens a dialog', async () => {
      const host = await mountField();

      expect(getTrigger(host)).toHaveAttribute('aria-haspopup', 'dialog');
    });

    it('marks the trigger as expanded while the calendar is open', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getTrigger(host)).toHaveAttribute('aria-expanded', 'true');
    });

    it('focuses the previous-month button when the calendar opens', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getShadow(host).activeElement).toBe(withinShadow(host).getByRole('button', { name: /previous month/i }));
    });

    it('opens on the month of the input value', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getHeading(host)).toHaveTextContent('March 2026');
    });

    it("opens on today's month when the input is empty", async () => {
      const host = await mountField('');

      await openCalendar(host);

      expect(getHeading(host)).toHaveTextContent('May 2026');
    });

    it('labels the dialog with its month heading', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(withinShadow(host).getByRole('dialog', { name: 'March 2026' })).toBe(getDialog(host));
    });

    it('announces the selected date when the calendar opens', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getCalendarAnnouncer(host)).toHaveTextContent('March 15, 2026 selected');
    });

    it('announces that no date is selected when the input is empty', async () => {
      const host = await mountField('');

      await openCalendar(host);

      expect(getCalendarAnnouncer(host)).toHaveTextContent('No date selected');
    });

    it('collapses the trigger when the dialog closes', async () => {
      const host = await mountField();
      await openCalendar(host);

      pressEscape(getDialog(host));

      expect(getTrigger(host)).toHaveAttribute('aria-expanded', 'false');
    });

    it('returns focus to the trigger when the dialog closes', async () => {
      const host = await mountField();
      await openCalendar(host);

      pressEscape(getDialog(host));

      expect(getShadow(host).activeElement).toBe(getTrigger(host));
    });

    it('closes from the close button', async () => {
      const host = await mountField();
      await openCalendar(host);

      withinShadow(host).getByRole('button', { name: 'Close' }).click();

      expect(getDialog(host).open).toBe(false);
    });

    it('closes on a press and release outside the calendar', async () => {
      const host = await mountField();
      await openCalendar(host);
      const dialog = getDialog(host);

      dialog.dispatchEvent(new PointerEvent('pointerdown', { clientX: 5, clientY: 5 }));
      dialog.dispatchEvent(new PointerEvent('pointerup', { clientX: 5, clientY: 5 }));

      expect(dialog.open).toBe(false);
    });

    it('disables the trigger while the input is disabled', async () => {
      const host = await mountField('disabled');

      expect(getTrigger(host)).toBeDisabled();
    });
  });

  describe('the month grid', () => {
    it('marks the selected day', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getDay(host, 'March 15, 2026')).toHaveAttribute('aria-selected', 'true');
    });

    it('marks other days as not selected', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(getDay(host, 'March 14, 2026')).toHaveAttribute('aria-selected', 'false');
    });

    it('marks today', async () => {
      const host = await mountField('');

      await openCalendar(host);

      expect(getDay(host, 'May 20, 2026')).toHaveAttribute('aria-current', 'date');
    });

    it('disables days before the input min', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');

      await openCalendar(host);

      expect(getDay(host, 'March 9, 2026')).toHaveAttribute('aria-disabled', 'true');
    });

    it('disables days after the input max', async () => {
      const host = await mountField('value="2026-03-15" max="2026-03-20"');

      await openCalendar(host);

      expect(getDay(host, 'March 21, 2026')).toHaveAttribute('aria-disabled', 'true');
    });

    it('disables the days listed in disabled-dates', async () => {
      const host = await mountField(undefined, 'locale="en-US" disabled-dates="2026-03-17 2026-03-18"');

      await openCalendar(host);

      expect(getDay(host, 'March 18, 2026')).toHaveAttribute('aria-disabled', 'true');
    });

    it('names each weekday column with the full day name', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(withinShadow(host).getByRole('columnheader', { name: 'Sunday' })).toBeInTheDocument();
    });

    it('starts the week on the first day of the locale', async () => {
      const host = await mountField(undefined, 'locale="nl-BE"');

      await openCalendar(host);

      expect(withinShadow(host).getAllByRole('columnheader')[0]).toHaveAccessibleName('maandag');
    });

    it('follows the browser language without a locale', async () => {
      const language = vi.spyOn(navigator, 'language', 'get').mockReturnValue('nl-BE');
      onTestFinished(() => language.mockRestore());
      const host = await mountField(undefined, '');

      await openCalendar(host);

      expect(getHeading(host)).toHaveTextContent('maart 2026');
    });

    it('fires artui-month-change with the first and last visible day before drawing', async () => {
      const host = await mountField();
      const ranges: unknown[] = [];
      host.addEventListener('artui-month-change', (event) => ranges.push((event as CustomEvent).detail));

      await openCalendar(host);

      expect(ranges).toEqual([{ start: '2026-03-01', end: '2026-04-04' }]);
    });

    it('applies disabled-dates written by an artui-month-change listener', async () => {
      const host = await mountField();
      host.addEventListener('artui-month-change', () => host.setAttribute('disabled-dates', '2026-03-16'));

      await openCalendar(host);

      expect(getDay(host, 'March 16, 2026')).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('week start', () => {
    it('orders the weekday columns from the day week-start names', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="wednesday"');

      await openCalendar(host);

      expect(withinShadow(host).getAllByRole('columnheader').map(getFullDayName)).toEqual([
        'Wednesday',
        'Thursday',
        'Friday',
        'Saturday',
        'Sunday',
        'Monday',
        'Tuesday',
      ]);
    });

    it('puts the week-start day in the first column of the grid', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="wednesday"');

      await openCalendar(host);

      expect(getFirstGridDate(host)).toBe('2026-02-25');
    });

    it('starts the week on Saturday in a Saturday-start locale', async () => {
      const host = await mountField(undefined, 'locale="ar-EG"');

      await openCalendar(host);

      expect(getFirstGridDate(host)).toBe('2026-02-28');
    });

    it('starts the week on Sunday in a Sunday-start locale', async () => {
      const host = await mountField(undefined, 'locale="en-US"');

      await openCalendar(host);

      expect(getFirstGridDate(host)).toBe('2026-03-01');
    });

    it('lets week-start override the first day of the locale', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="monday"');

      await openCalendar(host);

      expect(getFirstGridDate(host)).toBe('2026-02-23');
    });

    it('falls back to the first day of the locale for a week-start that is not a day', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="Monday"');

      await openCalendar(host);

      expect(getFirstGridDate(host)).toBe('2026-03-01');
    });

    it('still moves to the first day of the month with Home', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="wednesday"');
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'Home');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 1, 2026'));
    });

    it('still moves to the last day of the month with End', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="wednesday"');
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'End');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 31, 2026'));
    });

    it('redraws the open calendar when week-start changes', async () => {
      const host = await mountField();
      await openCalendar(host);

      host.setAttribute('week-start', 'friday');
      await flush();

      expect(withinShadow(host).getAllByRole('columnheader')[0]).toHaveAccessibleName('Friday');
    });

    it('redraws the open calendar when the locale changes to one with the same first day', async () => {
      const host = await mountField();
      host.setAttribute('locale', 'en-US');
      await openCalendar(host);

      host.setAttribute('locale', 'ja-JP');
      await flush();

      expect(getHeading(host)).toHaveTextContent('2026年3月');
    });

    it('keeps focus on the focused day when week-start changes', async () => {
      const host = await mountField();
      await openCalendar(host);
      getDay(host, 'March 15, 2026').focus();

      host.setAttribute('week-start', 'friday');
      await flush();

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 15, 2026'));
    });
  });

  describe('keyboard', () => {
    it('moves to the next day with ArrowRight', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'ArrowRight');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 16, 2026'));
    });

    it('moves to the previous day with ArrowLeft', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'ArrowLeft');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 14, 2026'));
    });

    it('moves a week on with ArrowDown', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'ArrowDown');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 22, 2026'));
    });

    it('moves a week back with ArrowUp', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'ArrowUp');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 8, 2026'));
    });

    it('moves to the first day of the month with Home', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'Home');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 1, 2026'));
    });

    it('moves to the last day of the month with End', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'End');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'March 31, 2026'));
    });

    it('shows the next month with PageDown', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'PageDown');

      expect(getHeading(host)).toHaveTextContent('April 2026');
    });

    it('shows the previous month with PageUp', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'PageUp');

      expect(getHeading(host)).toHaveTextContent('February 2026');
    });

    it('keeps the day of the month with PageDown', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'PageDown');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'April 15, 2026'));
    });

    it('clamps PageDown to the last day of a shorter month', async () => {
      const host = await mountField('value="2026-03-31"');
      await openCalendar(host);

      press(getDay(host, 'March 31, 2026'), 'PageDown');

      expect(getShadow(host).activeElement).toBe(getDay(host, 'April 30, 2026'));
    });

    it('shows the next month when an arrow key leaves the month', async () => {
      const host = await mountField('value="2026-03-31"');
      await openCalendar(host);

      press(getDay(host, 'March 31, 2026'), 'ArrowRight');

      expect(getHeading(host)).toHaveTextContent('April 2026');
    });

    it('announces the month an arrow key moves into', async () => {
      const host = await mountField('value="2026-03-31"');
      await openCalendar(host);

      press(getDay(host, 'March 31, 2026'), 'ArrowRight');
      await flush();

      expect(getCalendarAnnouncer(host)).toHaveTextContent('April 2026');
    });

    it('moves the tab stop onto the newly focused day', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 15, 2026'), 'ArrowRight');

      expect(getDay(host, 'March 16, 2026')).toHaveAttribute('tabindex', '0');
    });

    it('takes the tab stop off the day focus left', async () => {
      const host = await mountField();
      await openCalendar(host);
      const start = getDay(host, 'March 15, 2026');

      press(start, 'ArrowRight');

      expect(start).toHaveAttribute('tabindex', '-1');
    });

    it('picks the focused day with Enter', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 16, 2026'), 'Enter');

      expect(getInput(host)).toHaveValue('2026-03-16');
    });

    it('picks the focused day with Space', async () => {
      const host = await mountField();
      await openCalendar(host);

      press(getDay(host, 'March 16, 2026'), ' ');

      expect(getInput(host)).toHaveValue('2026-03-16');
    });

    it('does not pick a disabled day with Enter', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');
      await openCalendar(host);

      press(getDay(host, 'March 5, 2026'), 'Enter');

      expect(getInput(host)).toHaveValue('2026-03-15');
    });
  });

  describe('picking a day', () => {
    it('writes the ISO date to the input', async () => {
      const host = await mountField();
      await openCalendar(host);

      getDay(host, 'March 20, 2026').click();

      expect(getInput(host)).toHaveValue('2026-03-20');
    });

    it("fires the input's change event with the new value", async () => {
      const host = await mountField();
      const values = recordValues(getInput(host), 'change');
      await openCalendar(host);

      getDay(host, 'March 20, 2026').click();

      expect(values).toEqual(['2026-03-20']);
    });

    it("fires the input's input event with the new value", async () => {
      const host = await mountField();
      const values = recordValues(getInput(host), 'input');
      await openCalendar(host);

      getDay(host, 'March 20, 2026').click();

      expect(values).toEqual(['2026-03-20']);
    });

    it('closes the calendar', async () => {
      const host = await mountField();
      await openCalendar(host);

      getDay(host, 'March 20, 2026').click();

      expect(getDialog(host).open).toBe(false);
    });

    it('ignores a click on a disabled day', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');
      await openCalendar(host);

      getDay(host, 'March 5, 2026').click();

      expect(getInput(host)).toHaveValue('2026-03-15');
    });
  });

  describe('month buttons', () => {
    it('shows the next month', async () => {
      const host = await mountField();
      await openCalendar(host);

      withinShadow(host).getByRole('button', { name: /next month/i }).click();

      expect(getHeading(host)).toHaveTextContent('April 2026');
    });

    it('shows the previous month', async () => {
      const host = await mountField();
      await openCalendar(host);

      withinShadow(host).getByRole('button', { name: /previous month/i }).click();

      expect(getHeading(host)).toHaveTextContent('February 2026');
    });

    it('names the month the next button goes to', async () => {
      const host = await mountField();

      await openCalendar(host);

      expect(withinShadow(host).getByRole('button', { name: 'Next month, April 2026' })).toBeInTheDocument();
    });

    it('announces the new month', async () => {
      const host = await mountField();
      await openCalendar(host);

      withinShadow(host).getByRole('button', { name: /next month/i }).click();
      await flush();

      expect(getCalendarAnnouncer(host)).toHaveTextContent('April 2026');
    });
  });

  describe('the value attribute', () => {
    it('leaves the input alone for the host value it was connected with', async () => {
      const host = await mountField(undefined, 'locale="en-US" value=""');

      expect(getInput(host)).toHaveValue('2026-03-15');
    });

    it('updates the input when the host value changes', async () => {
      const host = await mountField(undefined, 'locale="en-US" value="2026-03-15"');

      host.setAttribute('value', '2026-07-01');
      await flush();

      expect(getInput(host)).toHaveValue('2026-07-01');
    });
  });

  describe('validation', () => {
    it('marks the input as valid before the user changes it', async () => {
      const host = await mountField('required');

      expect(getInput(host)).toHaveAttribute('aria-invalid', 'false');
    });

    it('explains a date before min once the user changes it', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');

      changeValue(getInput(host), '2026-03-01');

      expect(host.querySelector('#dob-error')).toHaveTextContent('Enter a date on or after March 10, 2026.');
    });

    it('explains a date after max once the user changes it', async () => {
      const host = await mountField('value="2026-03-15" max="2026-03-20"');

      changeValue(getInput(host), '2026-03-25');

      expect(host.querySelector('#dob-error')).toHaveTextContent('Enter a date on or before March 20, 2026.');
    });

    it('marks the input invalid while the message shows', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');

      changeValue(getInput(host), '2026-03-01');

      expect(getInput(host)).toHaveAttribute('aria-invalid', 'true');
    });

    it('explains a missing required date after a submit attempt', async () => {
      const host = await mountField('required');

      getInput(host).checkValidity();

      expect(host.querySelector('#dob-error')).toHaveTextContent('Enter a date.');
    });

    it('clears the message once the date is fixed', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');
      changeValue(getInput(host), '2026-03-01');

      changeValue(getInput(host), '2026-03-12');

      expect(host.querySelector('#dob-error')).toHaveTextContent('');
    });

    it('keeps a message the author wrote', async () => {
      const host = await mount(
        `<artui-datepicker><label for="dob">Date of birth</label>
          <input id="dob" type="date" aria-describedby="dob-error">
          <p data-artui-error-message id="dob-error">This date is already booked.</p></artui-datepicker>`,
        'artui-datepicker',
      );

      changeValue(getInput(host), '2026-03-12');

      expect(host.querySelector('#dob-error')).toHaveTextContent('This date is already booked.');
    });

    it('marks the input invalid while an author message shows', async () => {
      const host = await mount(
        `<artui-datepicker><label for="dob">Date of birth</label>
          <input id="dob" type="date" aria-describedby="dob-error">
          <p data-artui-error-message id="dob-error">This date is already booked.</p></artui-datepicker>`,
        'artui-datepicker',
      );

      expect(getInput(host)).toHaveAttribute('aria-invalid', 'true');
    });

    it('announces a new error with the field name a moment later', async () => {
      const host = await mountField('value="2026-03-15" min="2026-03-10"');
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: TODAY });
      changeValue(getInput(host), '2026-03-01');

      vi.advanceTimersByTime(500);
      await Promise.resolve();

      expect(getErrorAnnouncer(host)).toHaveTextContent(
        'Date of birth: Enter a date on or after March 10, 2026.',
      );
    });
  });

  describe('error announcements', () => {
    it('announces an error the author writes after load', async () => {
      const host = await mountField();
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: TODAY });

      (host.querySelector('#dob-error') as HTMLElement).textContent = 'This date is already booked.';
      await vi.advanceTimersByTimeAsync(500);

      expect(getErrorAnnouncer(host)).toHaveTextContent('Date of birth: This date is already booked.');
    });

    it('does not announce an error that is in the page on load', async () => {
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: TODAY });
      document.body.innerHTML = `<artui-datepicker><label for="dob">Date of birth</label>
        <input id="dob" type="date" aria-describedby="dob-error">
        <p data-artui-error-message id="dob-error">This date is already booked.</p></artui-datepicker>`;

      await vi.advanceTimersByTimeAsync(500);

      expect(getErrorAnnouncer(document.querySelector('artui-datepicker') as HTMLElement)).toHaveTextContent('');
    });

    it('leaves the error of a failed submit to the browser focusing the field', async () => {
      const host = await mountField('required');
      vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: TODAY });

      getInput(host).checkValidity();
      await vi.advanceTimersByTimeAsync(500);

      expect(getErrorAnnouncer(host)).toHaveTextContent('');
    });
  });

  describe('misuse in development', () => {
    it('accepts a labelled date input', async () => {
      const host = await mountField();

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts an aria-labelledby that resolves', async () => {
      const host = await mount(
        '<span id="dob-label">Date of birth</span><artui-datepicker><input type="date" aria-labelledby="dob-label"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a date input', async () => {
      const host = await mount('<artui-datepicker><input type="text" aria-label="Date"></artui-datepicker>', 'artui-datepicker');

      expect(host).toHaveAttribute(ERROR, 'It needs an <input type="date"> inside it.');
    });

    it('reports a host with two date inputs', async () => {
      const host = await mount(
        '<artui-datepicker><input type="date" aria-label="From"><input type="date" aria-label="To"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(ERROR, 'It wraps one date input. Give each <input type="date"> its own <artui-datepicker>.');
    });

    it('reports a date input without a name', async () => {
      const host = await mount('<artui-datepicker><input type="date"></artui-datepicker>', 'artui-datepicker');

      expect(host).toHaveAttribute(
        ERROR,
        'The date input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('reports an empty label', async () => {
      const host = await mount(
        '<artui-datepicker><label for="dob"> </label><input id="dob" type="date"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(ERROR, 'The date input is named "" by its <label>, which says nothing. Write a name that says what it is for.');
    });

    it('reports a placeholder aria-label', async () => {
      const host = await mount('<artui-datepicker><input type="date" aria-label=" "></artui-datepicker>', 'artui-datepicker');

      expect(host).toHaveAttribute(ERROR, 'The date input is named "" by its aria-label, which says nothing. Write a name that says what it is for.');
    });

    it('reports an aria-labelledby that resolves to nothing', async () => {
      const host = await mount(
        '<artui-datepicker><input type="date" aria-labelledby="missing"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(ERROR, 'The date input has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.');
    });

    it('reports a label and an aria-label together', async () => {
      const host = await mount(
        '<artui-datepicker><label for="dob">Date of birth</label><input id="dob" type="date" aria-label="Birthday"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The date input has both a <label> and aria-label. Keep one: aria-label replaces the visible label for screen readers.',
      );
    });

    it('reports a label and an aria-labelledby together', async () => {
      const host = await mount(
        '<span id="dob-label">Birthday</span><artui-datepicker><label for="dob">Date of birth</label><input id="dob" type="date" aria-labelledby="dob-label"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The date input has both a <label> and aria-labelledby. Keep one: aria-labelledby replaces the visible label for screen readers.',
      );
    });

    it('reports an aria-label and an aria-labelledby together', async () => {
      const host = await mount(
        '<span id="dob-label">Date of birth</span><artui-datepicker><input type="date" aria-label="Birthday" aria-labelledby="dob-label"></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'The date input has both aria-label and aria-labelledby. Keep one of them.',
      );
    });

    it('reports an error message the input does not reference', async () => {
      const host = await mount(
        '<artui-datepicker><input type="date" aria-label="Date of birth"><p data-artui-error-message id="dob-error"></p></artui-datepicker>',
        'artui-datepicker',
      );

      expect(host).toHaveAttribute(ERROR, 'The error message needs an id that the date input lists in aria-describedby.');
    });

    it('warns about an error message written after the input', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      onTestFinished(() => warnSpy.mockRestore());

      await mount(
        '<artui-datepicker><input type="date" aria-label="Date of birth" aria-describedby="dob-error"><p data-artui-error-message id="dob-error"></p></artui-datepicker>',
        'artui-datepicker',
      );

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.2]'));
    });

    it('does not warn about an error message written before the input', async () => {
      const warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
      onTestFinished(() => warnSpy.mockRestore());

      await mountField();

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('reports a locale that is not a BCP-47 tag', async () => {
      const host = await mountField(undefined, 'locale="not-valid-locale-xyz"');

      expect(host).toHaveAttribute(
        ERROR,
        'locale="not-valid-locale-xyz" is not a valid BCP-47 language tag. Use a tag such as "nl-BE", or remove it to follow the browser language.',
      );
    });

    it('reports a week-start that is not a day of the week', async () => {
      const host = await mountField(undefined, 'locale="en-US" week-start="Monday"');

      expect(host).toHaveAttribute(
        ERROR,
        'week-start="Monday" is not a day of the week. Use sunday, monday, tuesday, wednesday, thursday, friday or saturday, in lowercase, or remove it to start the week on the first day of the locale.',
      );
    });

    it('logs the WCAG criterion', async () => {
      await mount('<artui-datepicker><input type="date"></artui-datepicker>', 'artui-datepicker');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-datepicker> [WCAG 4.1.2]: The date input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });

    it('clears the report once the input gets a name', async () => {
      const host = await mount('<artui-datepicker><input type="date"></artui-datepicker>', 'artui-datepicker');

      getInput(host).setAttribute('aria-label', 'Date of birth');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/datepicker/datepicker-element')).resolves.toBeDefined();
    });
  });
});
