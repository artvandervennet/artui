import { fireEvent, screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, onTestFinished, vi } from 'vitest';
import { createSSRApp, defineComponent, h, nextTick, ref } from 'vue';

import Datepicker from '../../../components/datepicker/vue/datepicker.vue';
import { flush, withinShadow } from '../../helpers';
import { installPlatformShims, pressEscape } from '../../platform-shims';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';

import {
  getCalendarAnnouncer,
  getDialog,
  getErrorAnnouncer,
  getHeading,
  getShadow,
  getTrigger,
} from '../datepicker-helpers';

// Stable reference date used across tests: 15 May 2026
const MAY_15 = new Date(2026, 4, 15);

// What the tests take for today. Without a value the calendar opens on today's month, so a
// test that looks for a day in May 2026 only passes while the clock says May 2026.
const TODAY = new Date(2026, 4, 20);

const noop = (): void => {};

function getHost(): HTMLElement {
  return document.querySelector('artui-datepicker') as HTMLElement;
}

// The calendar lives in the element's shadow root, which `screen` does not search.
// NOTE: jsdom does not clear its computed-style cache when something inside a
// shadow root changes, so a role query keeps seeing the dialog as it was the
// first time it looked. Tests find the trigger without a role query and check
// a closed dialog through `open`.
function calendar(): ReturnType<typeof withinShadow> {
  return withinShadow(getHost());
}

function getErrorMessage(input: HTMLElement): HTMLElement | null {
  return document.getElementById(input.getAttribute('aria-describedby') as string);
}

describe('Datepicker (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    // Only Date is faked: user-event and Vue keep their real timers.
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(TODAY);

    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

    // jsdom has no showModal/close; the shims give the element the platform's dialog.
    installPlatformShims();
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  // Label and accessible name

  it('renders a visible label and associates it with the input', async () => {
    await mountVue(() => h(Datepicker, { label: 'Appointment date', modelValue: null }));

    expect(screen.getByLabelText('Appointment date')).toBeInTheDocument();
  });

  it('wires aria-label to the input when label prop is absent', async () => {
    await mountVue(() => h(Datepicker, { 'aria-label': 'Appointment date', modelValue: null }));

    expect(screen.getByLabelText('Appointment date')).toHaveAttribute('type', 'date');
  });

  it('wires aria-labelledby to the input', async () => {
    await mountVue(() => [
      h('span', { id: 'external-label' }, 'Appointment date'),
      h(Datepicker, { 'aria-labelledby': 'external-label', modelValue: null }),
    ]);

    expect(screen.getByLabelText('Appointment date')).toHaveAttribute('type', 'date');
  });

  it('passes weekStart to the element as week-start', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, weekStart: 'monday' }));

    expect(getHost()).toHaveAttribute('week-start', 'monday');
  });

  // Server HTML and hydration

  // The same string as datepicker.vue.server.test.ts, which renders the SSR build.
  it('renders the labelled date input into the server HTML', async () => {
    const html = await renderVueToString(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    expect(html).toBe(
      '<artui-datepicker value="2026-05-15" locale="en-US"><label for="v-0-input">Date</label>' +
        '<input id="v-0-input" type="date" value="2026-05-15" aria-describedby="v-0-error" aria-invalid="false">' +
        '<p id="v-0-error" data-artui-error-message></p></artui-datepicker>',
    );
  });

  // The same string as datepicker.vue.server.test.ts, which renders the SSR build.
  it('renders every input attribute and the error into the server HTML', async () => {
    const html = await renderVueToString(() =>
      h(Datepicker, {
        'aria-label': 'Date',
        modelValue: null,
        name: 'appointment',
        min: MAY_15,
        max: new Date(2026, 11, 31),
        required: true,
        error: 'This date is taken',
      }),
    );

    expect(html).toBe(
      '<artui-datepicker value><!--v-if-->' +
        '<input id="v-0-input" type="date" name="appointment" value min="2026-05-15" max="2026-12-31" required aria-label="Date" aria-describedby="v-0-error" aria-invalid="true">' +
        '<p id="v-0-error" data-artui-error-message>This date is taken</p></artui-datepicker>',
    );
  });

  it('hydrates server HTML without a mismatch', async () => {
    const { warnings } = await hydrateVue(() =>
      h(Datepicker, { label: 'Date', modelValue: MAY_15, 'onUpdate:modelValue': noop, locale: 'en-US' }),
    );

    expect(warnings).toEqual([]);
  });

  it('hydrates an empty date without a mismatch', async () => {
    const { warnings } = await hydrateVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    expect(warnings).toEqual([]);
  });

  it('hydrates an error message without a mismatch', async () => {
    const { warnings } = await hydrateVue(() =>
      h(Datepicker, { label: 'Date', modelValue: null, error: 'This date is taken' }),
    );

    expect(warnings).toEqual([]);
  });

  it('hydrates an aria-label field with every input attribute without a mismatch', async () => {
    const { warnings } = await hydrateVue(() =>
      h(Datepicker, {
        'aria-label': 'Date',
        modelValue: MAY_15,
        name: 'appointment',
        min: MAY_15,
        max: new Date(2026, 11, 31),
        required: true,
      }),
    );

    expect(warnings).toEqual([]);
  });

  it('hydrates a labelled field without a console error', async () => {
    await hydrateVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    expect(errorSpy).not.toHaveBeenCalled();
  });

  it('emits the typed date after hydration', async () => {
    const handleChange = vi.fn();
    await hydrateVue(() => h(Datepicker, { label: 'Date', modelValue: null, 'onUpdate:modelValue': handleChange }));

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-05-15' } });

    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it('disables the days isDateDisabled rejects after hydration', async () => {
    const user = userEvent.setup();
    await hydrateVue(() =>
      h(Datepicker, { label: 'Date', modelValue: MAY_15, isDateDisabled: (d: Date) => d.getDay() === 0, locale: 'en-US' }),
    );

    await user.click(getTrigger(getHost()));

    // 17 May 2026 is a Sunday.
    expect(calendar().getByRole('gridcell', { name: 'May 17, 2026' })).toHaveAttribute('aria-disabled', 'true');
  });

  // React's defaultValue does the same: hydration leaves the live value alone.
  it('keeps a date the user typed before hydration', async () => {
    const render = () => h(Datepicker, { label: 'Date', modelValue: MAY_15 });
    const container = document.createElement('div');
    container.innerHTML = await renderVueToString(render);
    document.body.append(container);
    await flush();
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-05-20' } });
    const app = createSSRApp(render);
    onTestFinished(() => app.unmount());

    app.mount(container);
    await flush();

    expect(screen.getByLabelText('Date')).toHaveValue('2026-05-20');
  });

  // A `value` attribute would set the date behind the bound value's back.
  it('drops a value attribute instead of passing it to the host', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, value: '2020-01-01' } as never));

    expect(getHost()).toHaveAttribute('value', '2026-05-15');
  });

  it('mounts without a Vue warning', async () => {
    const { warnings } = await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, 'onUpdate:modelValue': noop }));

    expect(warnings).toEqual([]);
  });

  // Calendar open / close

  it('opens the calendar popup on trigger button click', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('dialog')).toBeInTheDocument();
  });

  it('closes the calendar on Escape', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));
    await user.click(getTrigger(getHost()));

    // The browser closes a modal dialog on Escape; jsdom needs it done for it.
    pressEscape(getDialog(getHost()));

    expect(getDialog(getHost()).open).toBe(false);
  });

  it('returns focus to the trigger after Escape', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));
    const trigger = getTrigger(getHost());
    await user.click(trigger);

    pressEscape(getDialog(getHost()));

    expect(getShadow(getHost()).activeElement).toBe(trigger);
  });

  it('closes the calendar on close button click', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));
    await user.click(getTrigger(getHost()));

    await user.click(calendar().getByRole('button', { name: /close/i }));

    expect(getDialog(getHost()).open).toBe(false);
  });

  it('returns focus to the trigger after the close button', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));
    const trigger = getTrigger(getHost());
    await user.click(trigger);

    await user.click(calendar().getByRole('button', { name: /close/i }));

    expect(getShadow(getHost()).activeElement).toBe(trigger);
  });

  // Dialog ARIA attributes

  // A native modal <dialog> already exposes role="dialog" and modality; aria-modal is not added.
  it('labels the dialog with the h2 heading through aria-labelledby', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    const headingId = calendar().getByRole('dialog').getAttribute('aria-labelledby') as string;
    expect(getShadow(getHost()).getElementById(headingId)?.tagName).toBe('H2');
  });

  it('names the trigger Open date picker', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    expect(getTrigger(getHost())).toHaveAccessibleName('Open date picker');
  });

  it('gives the trigger aria-haspopup="dialog"', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    expect(getTrigger(getHost())).toHaveAttribute('aria-haspopup', 'dialog');
  });

  it('sets aria-expanded="false" on the trigger while the calendar is closed', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    expect(getTrigger(getHost())).toHaveAttribute('aria-expanded', 'false');
  });

  it('sets aria-expanded="true" on the trigger once the calendar opens', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    await user.click(getTrigger(getHost()));

    expect(getTrigger(getHost())).toHaveAttribute('aria-expanded', 'true');
  });

  // Day cell ARIA attributes

  it('selected day has aria-selected="true"', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('gridcell', { name: 'May 15, 2026' })).toHaveAttribute('aria-selected', 'true');
  });

  it('non-selected days have aria-selected="false"', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('gridcell', { name: 'May 14, 2026' })).toHaveAttribute('aria-selected', 'false');
  });

  it('disabled days have aria-disabled="true"', async () => {
    const user = userEvent.setup();
    // May 1 is before min, so it should be disabled
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, min: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('gridcell', { name: 'May 1, 2026' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('days isDateDisabled rejects have aria-disabled="true"', async () => {
    const user = userEvent.setup();
    await mountVue(() =>
      h(Datepicker, { label: 'Date', modelValue: MAY_15, isDateDisabled: (d: Date) => d.getDay() === 0, locale: 'en-US' }),
    );

    await user.click(getTrigger(getHost()));

    // 17 May 2026 is a Sunday.
    expect(calendar().getByRole('gridcell', { name: 'May 17, 2026' })).toHaveAttribute('aria-disabled', 'true');
  });

  // Weekday column headers

  it('exposes the full weekday name as the column header accessible name', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    // The visible "Sun" is aria-hidden; the column header's accessible name is
    // the full day name so screen readers announce "Sunday", not "Sun".
    expect(calendar().getByRole('columnheader', { name: 'Sunday' })).toBeInTheDocument();
  });

  // Day selection

  it('clicking a day emits the selected date', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    await mountVue(() =>
      h(Datepicker, { label: 'Date', modelValue: null, 'onUpdate:modelValue': handleChange, locale: 'en-US' }),
    );
    await user.click(getTrigger(getHost()));

    await user.click(calendar().getByRole('gridcell', { name: 'May 15, 2026' }));

    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it('updates the date bound with v-model', async () => {
    const user = userEvent.setup();
    const Form = defineComponent(() => {
      const date = ref<Date | null>(null);
      return () =>
        h(Datepicker, {
          label: 'Date',
          modelValue: date.value,
          'onUpdate:modelValue': (next: Date | null) => (date.value = next),
          locale: 'en-US',
        });
    });
    await mountVue(Form);
    await user.click(getTrigger(getHost()));

    await user.click(calendar().getByRole('gridcell', { name: 'May 15, 2026' }));
    await flush();

    expect(getHost()).toHaveAttribute('value', '2026-05-15');
  });

  it('disabled days cannot be selected', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    await mountVue(() =>
      h(Datepicker, {
        label: 'Date',
        modelValue: null,
        'onUpdate:modelValue': handleChange,
        isDateDisabled: (d: Date) => d.getDay() === 0,
        locale: 'en-US',
      }),
    );
    await user.click(getTrigger(getHost()));
    const disabled = getShadow(getHost()).querySelector<HTMLElement>('[role="gridcell"][aria-disabled="true"]');

    // fireEvent skips user-event's pointer checks; the element still guards the pick.
    fireEvent.click(disabled as HTMLElement);

    expect(handleChange).not.toHaveBeenCalled();
  });

  // Keyboard grid navigation

  it('ArrowRight moves focus to the next day', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{ArrowRight}');

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('gridcell', { name: 'May 16, 2026' }));
  });

  it('moves the roving tab stop onto the newly focused day', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{ArrowRight}');

    expect(calendar().getByRole('gridcell', { name: 'May 16, 2026' })).toHaveAttribute('tabindex', '0');
  });

  it('takes the roving tab stop off the day focus left', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    const focused = calendar().getByRole('gridcell', { name: 'May 15, 2026' });
    focused.focus();

    await user.keyboard('{ArrowRight}');

    expect(focused).toHaveAttribute('tabindex', '-1');
  });

  it('ArrowDown moves focus to the same weekday next week', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{ArrowDown}');

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('gridcell', { name: 'May 22, 2026' }));
  });

  it('ArrowLeft moves focus to the previous day', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{ArrowLeft}');

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('gridcell', { name: 'May 14, 2026' }));
  });

  it('ArrowUp moves focus to the same weekday previous week', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{ArrowUp}');

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('gridcell', { name: 'May 8, 2026' }));
  });

  it('Enter on a focused day emits it', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    await mountVue(() =>
      h(Datepicker, { label: 'Date', modelValue: MAY_15, 'onUpdate:modelValue': handleChange, locale: 'en-US' }),
    );
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 16, 2026' }).focus();

    await user.keyboard('{Enter}');

    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 16));
  });

  it('Enter on a focused day closes the dialog', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 16, 2026' }).focus();

    await user.keyboard('{Enter}');

    expect(getDialog(getHost()).open).toBe(false);
  });

  it('Home moves focus to first day of the displayed month', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{Home}');

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('gridcell', { name: 'May 1, 2026' }));
  });

  it('End moves focus to last day of the displayed month', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{End}');

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('gridcell', { name: 'May 31, 2026' }));
  });

  it('PageDown navigates to next month', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{PageDown}');

    expect(getHeading(getHost()).textContent).toMatch(/June.*2026/i);
  });

  it('PageUp navigates to previous month', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    calendar().getByRole('gridcell', { name: 'May 15, 2026' }).focus();

    await user.keyboard('{PageUp}');

    expect(getHeading(getHost()).textContent).toMatch(/April.*2026/i);
  });

  // Input / text entry

  it('entering a valid date via input change emits it', async () => {
    const handleChange = vi.fn();
    await mountVue(() =>
      h(Datepicker, { label: 'Date', modelValue: null, 'onUpdate:modelValue': handleChange, locale: 'en-US' }),
    );

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-05-15' } });

    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it('entering a date before min shows an error message wired via aria-describedby', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, min: MAY_15, locale: 'en-US' }));
    const input = screen.getByLabelText('Date');

    fireEvent.change(input, { target: { value: '2026-05-01' } });

    expect(getErrorMessage(input)?.textContent).toMatch(/on or after May 15, 2026/i);
  });

  it('input and change events without key presses emit the date (voice/autofill regression)', async () => {
    const handleChange = vi.fn();
    await mountVue(() =>
      h(Datepicker, { label: 'Date', modelValue: null, 'onUpdate:modelValue': handleChange, locale: 'en-US' }),
    );
    const input = screen.getByLabelText('Date') as HTMLInputElement;

    // Voice-control software and autofill set the value and fire input/change, never keydown.
    input.value = '2026-05-15';
    fireEvent.input(input);
    fireEvent.change(input);

    expect(handleChange).toHaveBeenCalledWith(new Date(2026, 4, 15));
  });

  it('clears to null when the input is emptied', async () => {
    const handleChange = vi.fn();
    await mountVue(() =>
      h(Datepicker, { label: 'Date', modelValue: MAY_15, 'onUpdate:modelValue': handleChange, locale: 'en-US' }),
    );

    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '' } });

    expect(handleChange).toHaveBeenCalledWith(null);
  });

  it('shows a new bound date in the input', async () => {
    const value = ref<Date | null>(MAY_15);
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: value.value, locale: 'en-US' }));

    value.value = new Date(2026, 6, 1);
    await flush();

    expect(screen.getByLabelText('Date')).toHaveValue('2026-07-01');
  });

  it('writes a new bound date over a date the user entered', async () => {
    const value = ref<Date | null>(MAY_15);
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: value.value, locale: 'en-US' }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-05-20' } });

    value.value = new Date(2026, 6, 1);
    await flush();

    expect(screen.getByLabelText('Date')).toHaveValue('2026-07-01');
  });

  it('empties the input when the bound date becomes null', async () => {
    const value = ref<Date | null>(MAY_15);
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: value.value, locale: 'en-US' }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-05-20' } });

    value.value = null;
    await flush();

    expect(screen.getByLabelText('Date')).toHaveValue('');
  });

  it('keeps the date the user entered when the component renders again', async () => {
    const error = ref<string | undefined>(undefined);
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, error: error.value, locale: 'en-US' }));
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2026-05-20' } });

    error.value = 'This date is taken';
    await flush();

    expect(screen.getByLabelText('Date')).toHaveValue('2026-05-20');
  });

  it('submits the date under the name prop', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', name: 'appointment', modelValue: MAY_15 }));

    expect(screen.getByLabelText('Date')).toHaveAttribute('name', 'appointment');
  });

  it('external error prop is displayed and wired via aria-describedby', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, error: 'Date is required' }));

    expect(getErrorMessage(screen.getByLabelText('Date'))?.textContent).toBe('Date is required');
  });

  it('announces an error prop that arrives after the first render', async () => {
    const error = ref<string | undefined>(undefined);
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, error: error.value, locale: 'en-US' }));
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'], now: TODAY });

    error.value = 'This date is taken';
    await nextTick();
    await vi.advanceTimersByTimeAsync(500);

    expect(getErrorAnnouncer(getHost())).toHaveTextContent('Date: This date is taken');
  });

  // min / max constraints

  it('days before min are disabled', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, min: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('gridcell', { name: 'May 14, 2026' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('days after max are disabled', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, max: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('gridcell', { name: 'May 16, 2026' })).toHaveAttribute('aria-disabled', 'true');
  });

  // Runtime report

  it('reports an invalid BCP-47 locale', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, locale: 'not-valid-locale-xyz' }));

    expect(String(errorSpy.mock.calls[0]?.[0])).toContain('BCP-47');
  });

  // Live region

  it('aria-live region lives inside the dialog so the modal does not hide its announcements', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null }));

    await user.click(getTrigger(getHost()));

    expect(calendar().getByRole('dialog').querySelector('[aria-live="polite"]')).toBeInTheDocument();
  });

  it('aria-live region text updates when navigating months', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));
    await user.click(getTrigger(getHost()));
    const initialText = getCalendarAnnouncer(getHost()).textContent;

    await user.click(calendar().getByRole('button', { name: /next month/i }));

    expect(getCalendarAnnouncer(getHost()).textContent).not.toBe(initialText);
  });

  // Focus order on open (WCAG 2.4.3)

  it('focuses the previous-month button when calendar opens', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(getShadow(getHost()).activeElement).toBe(calendar().getByRole('button', { name: /previous month/i }));
  });

  it('announces the selected date in the live region when calendar opens', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: MAY_15, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(getCalendarAnnouncer(getHost()).textContent).toMatch(/May 15, 2026.*selected/i);
  });

  it('announces "No date selected" in the live region when no value is set on open', async () => {
    const user = userEvent.setup();
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, locale: 'en-US' }));

    await user.click(getTrigger(getHost()));

    expect(getCalendarAnnouncer(getHost()).textContent).toMatch(/no date selected/i);
  });

  // Specific validation error messages (WCAG 3.3.1)

  it('shows a max error naming the latest allowed date', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, max: MAY_15, locale: 'en-US' }));
    const input = screen.getByLabelText('Date');

    fireEvent.change(input, { target: { value: '2026-06-01' } });

    expect(getErrorMessage(input)?.textContent).toMatch(/on or before May 15, 2026/i);
  });

  it("names the limit in the locale's own month name", async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, min: MAY_15, locale: 'nl-BE' }));
    const input = screen.getByLabelText('Date');

    fireEvent.change(input, { target: { value: '2026-05-01' } });

    expect(getErrorMessage(input)?.textContent).toMatch(/15 mei 2026/i);
  });

  it('shows a required error after a submit attempt', async () => {
    await mountVue(() => h(Datepicker, { label: 'Date', modelValue: null, required: true, locale: 'en-US' }));
    const input = screen.getByLabelText('Date') as HTMLInputElement;

    input.checkValidity();

    expect(getErrorMessage(input)?.textContent).toBe('Enter a date.');
  });
});
