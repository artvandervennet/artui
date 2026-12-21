import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/field/field-element';
import '../../components/number-field/number-field-element';
import { flush, mount } from '../helpers';

import type { ArtuiNumberFieldElement } from '../../components/number-field/number-field-element';

const ERROR = 'data-artui-error';
const LABEL = '<label for="qty">Quantity</label>';
const HINT = '<p id="qty-hint" data-artui-hint>Up to 10 per order.</p>';
const ERROR_MESSAGE = '<p id="qty-error" data-artui-error-message></p>';

interface PageOptions {
  host?: string;
  input?: string;
  value?: string;
  inner?: string;
  after?: string;
  /** What the field holds before the number field. */
  texts?: string;
}

function field({
  host = 'locale="nl-BE"',
  input = '',
  value,
  inner,
  after = '',
  texts = `${LABEL}${HINT}${ERROR_MESSAGE}`,
}: PageOptions = {}): string {
  const valueAttribute = value === undefined ? '' : ` value="${value}"`;
  const content = inner ?? `<input id="qty" name="qty"${valueAttribute} ${input}>${after}`;
  return `<artui-field>${texts}<artui-number-field ${host}>${content}</artui-number-field></artui-field>`;
}

function form(inner: string): string {
  return `<form>${inner}<button type="submit">Send</button></form>`;
}

function getHost(): ArtuiNumberFieldElement {
  return document.querySelector('artui-number-field') as ArtuiNumberFieldElement;
}

function getInput(): HTMLInputElement {
  return document.getElementById('qty') as HTMLInputElement;
}

function getErrorMessage(): HTMLElement {
  return document.querySelector('[data-artui-error-message]') as HTMLElement;
}

function getButton(direction: 'decrement' | 'increment'): HTMLButtonElement {
  return getHost().querySelector(`[data-artui-${direction}]`) as HTMLButtonElement;
}

function getLiveRegion(selector = 'artui-number-field'): Element {
  return document.querySelector(selector)?.shadowRoot?.querySelector('[role="status"]') as Element;
}

async function type(text: string): Promise<void> {
  const input = getInput();
  input.focus();
  input.value = text;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
}

async function commit(): Promise<void> {
  const input = getInput();
  input.dispatchEvent(new Event('change', { bubbles: true }));
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  input.blur();
  await flush();
}

async function press(key: string, options: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...options });
  getInput().dispatchEvent(event);
  await flush();
  return event;
}

/**
 * The entries the form submits. jsdom does not fire \`formdata\` while it
 * builds them, as browsers do, so this fires it the way a browser would.
 */
function getSubmittedData(): FormData {
  const formElement = document.querySelector('form') as HTMLFormElement;
  const data = new FormData(formElement);
  const event = new Event('formdata', { bubbles: true });
  Object.defineProperty(event, 'formData', { value: data });
  formElement.dispatchEvent(event);
  return data;
}

/** Mounts with fake timers on: `mount` waits for a timer that would never run. */
async function mountWithFakeTimers(html: string): Promise<void> {
  document.body.innerHTML = html;
  await vi.advanceTimersByTimeAsync(0);
}

describe('<artui-number-field>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    vi.useRealTimers();
    document.body.innerHTML = '';
  });

  describe('semantics', () => {
    it('gives the input the spinbutton role', async () => {
      await mount(field(), 'artui-number-field');

      expect(getInput()).toHaveAttribute('role', 'spinbutton');
    });

    it('exposes the value as aria-valuenow', async () => {
      await mount(field({ value: '1.5', host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('aria-valuenow', '1.5');
    });

    it('leaves aria-valuenow out while the field is empty', async () => {
      await mount(field(), 'artui-number-field');

      expect(getInput()).not.toHaveAttribute('aria-valuenow');
    });

    it('exposes min as aria-valuemin', async () => {
      await mount(field({ host: 'locale="nl-BE" min="0" max="10"' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('aria-valuemin', '0');
    });

    it('exposes max as aria-valuemax', async () => {
      await mount(field({ host: 'locale="nl-BE" min="0" max="10"' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('aria-valuemax', '10');
    });

    it('reads the value with its unit through aria-valuetext', async () => {
      await mount(field({ value: '1.5', host: 'locale="nl-BE" step="0.5"', after: '<span data-artui-unit>kg</span>' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('aria-valuetext', '1,5 kg');
    });

    it('lists the hint in aria-describedby', async () => {
      await mount(field(), 'artui-number-field');

      expect(getInput()).toHaveAccessibleDescription('Up to 10 per order.');
    });

    it('describes an empty field with its unit, before the hint', async () => {
      await mount(field({ after: '<span data-artui-unit>kg</span>' }), 'artui-number-field');

      expect(getInput()).toHaveAccessibleDescription('kg Up to 10 per order.');
    });

    it('leaves the unit out of the description once the value says it', async () => {
      await mount(field({ value: '2', after: '<span data-artui-unit>kg</span>' }), 'artui-number-field');

      expect(getInput()).toHaveAccessibleDescription('Up to 10 per order.');
    });

    it('hides the visible unit, which the input already says', async () => {
      await mount(field({ after: '<span data-artui-unit>kg</span>' }), 'artui-number-field');

      expect(getHost().querySelector('[data-artui-unit]')).toHaveAttribute('aria-hidden', 'true');
    });

    it('keeps the ids the page put in aria-describedby', async () => {
      await mount(
        field({ input: 'aria-describedby="note"', after: '<p id="note">Per box.</p>' }),
        'artui-number-field',
      );

      expect(getInput()).toHaveAttribute('aria-describedby', 'note qty-hint');
    });

    it('asks for a keypad of digits for whole numbers from 0', async () => {
      await mount(field({ host: 'locale="nl-BE" min="0"' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('inputmode', 'numeric');
    });

    it('asks for a keypad with a decimal separator for a decimal step', async () => {
      await mount(field({ host: 'locale="nl-BE" min="0" step="0.01"' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('inputmode', 'decimal');
    });

    it('asks for no keypad when the number can be negative', async () => {
      await mount(field({ host: 'locale="nl-BE" min="-5"' }), 'artui-number-field');

      expect(getInput()).not.toHaveAttribute('inputmode');
    });

    it('turns spell checking off', async () => {
      await mount(field(), 'artui-number-field');

      expect(getInput()).toHaveAttribute('spellcheck', 'false');
    });

    it('turns off the history list that ArrowDown would open', async () => {
      await mount(field(), 'artui-number-field');

      expect(getInput()).toHaveAttribute('autocomplete', 'off');
    });

    it('keeps an autocomplete value the page set', async () => {
      await mount(field({ input: 'autocomplete="transaction-amount"' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('autocomplete', 'transaction-amount');
    });
  });

  describe('formatting', () => {
    it('writes the authored value in the locale', async () => {
      await mount(field({ value: '1234.5', host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');

      expect(getInput().value).toBe('1.234,5');
    });

    it('writes as many decimals as the step has', async () => {
      await mount(field({ value: '12.5', host: 'locale="nl-BE" step="0.01"' }), 'artui-number-field');

      expect(getInput().value).toBe('12,50');
    });

    it('follows the browser language without a locale', async () => {
      vi.spyOn(navigator, 'language', 'get').mockReturnValue('nl-BE');
      await mount(field({ value: '1.5', host: 'step="0.5"' }), 'artui-number-field');

      expect(getInput().value).toBe('1,5');
    });

    it('leaves text the user typed before the element ran', async () => {
      document.body.innerHTML = field({ value: '1', host: 'locale="nl-BE" step="0.5"' });
      getInput().value = '2,5';
      await flush();

      expect(getInput().value).toBe('2,5');
    });

    it('writes the typed number in the locale when the user leaves the field', async () => {
      await mount(field({ host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');

      await type('1234,5');
      await commit();

      expect(getInput().value).toBe('1.234,5');
    });

    it('leaves text that is not a number as typed', async () => {
      await mount(field(), 'artui-number-field');

      await type('12abc');
      await commit();

      expect(getInput().value).toBe('12abc');
    });
  });

  describe('value', () => {
    it('reads the number the user typed', async () => {
      await mount(field({ host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');

      await type('1,5');

      expect(getHost().value).toBe(1.5);
    });

    it('reads null for an empty field', async () => {
      await mount(field(), 'artui-number-field');

      expect(getHost().value).toBeNull();
    });

    it('reads null for text that is not a number', async () => {
      await mount(field(), 'artui-number-field');

      await type('abc');

      expect(getHost().value).toBeNull();
    });

    it('writes a number set through the property in the locale', async () => {
      await mount(field({ host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');

      getHost().value = 2.5;

      expect(getInput().value).toBe('2,5');
    });

    it('fires artui-change with the number when the user types one', async () => {
      await mount(field({ host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');
      const listener = vi.fn();
      getHost().addEventListener('artui-change', listener);

      await type('1,5');

      expect(listener.mock.calls[0]?.[0].detail).toEqual({ value: 1.5 });
    });

    it('fires artui-change with null when the text stops being a number', async () => {
      await mount(field({ value: '3' }), 'artui-number-field');
      const listener = vi.fn();
      getHost().addEventListener('artui-change', listener);

      await type('3x');

      expect(listener.mock.calls[0]?.[0].detail).toEqual({ value: null });
    });

    it('fires no artui-change when typing does not change the number', async () => {
      await mount(field({ value: '1' }), 'artui-number-field');
      const listener = vi.fn();
      getHost().addEventListener('artui-change', listener);

      await type('1,');

      expect(listener).not.toHaveBeenCalled();
    });

    it('writes a changed value attribute to the input', async () => {
      await mount(field({ host: 'locale="nl-BE" step="0.5" value="1"' }), 'artui-number-field');

      getHost().setAttribute('value', '2.5');
      await flush();

      expect(getInput().value).toBe('2,5');
    });

    it('keeps the typed text when the value attribute follows the same number', async () => {
      await mount(field({ host: 'locale="nl-BE" value="1"' }), 'artui-number-field');

      await type('1,');
      getHost().setAttribute('value', '1');
      await flush();

      expect(getInput().value).toBe('1,');
    });

    it('empties the field when the value attribute becomes empty', async () => {
      await mount(field({ host: 'locale="nl-BE" value="1"' }), 'artui-number-field');

      getHost().setAttribute('value', '');
      await flush();

      expect(getInput().value).toBe('');
    });
  });

  describe('keyboard', () => {
    it('steps up with ArrowUp', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');

      await press('ArrowUp');

      expect(getInput().value).toBe('3');
    });

    it('steps down with ArrowDown', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');

      await press('ArrowDown');

      expect(getInput().value).toBe('1');
    });

    it('keeps the caret keys from moving the caret', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');

      const event = await press('ArrowUp');

      expect(event.defaultPrevented).toBe(true);
    });

    it('steps by the step, written in the locale', async () => {
      await mount(field({ value: '1.5', host: 'locale="nl-BE" step="0.5"' }), 'artui-number-field');

      await press('ArrowUp');

      expect(getInput().value).toBe('2,0');
    });

    it('steps ten steps with PageUp', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');

      await press('PageUp');

      expect(getInput().value).toBe('12');
    });

    it('steps by large-step with PageDown', async () => {
      await mount(field({ value: '50', host: 'locale="nl-BE" large-step="25"' }), 'artui-number-field');

      await press('PageDown');

      expect(getInput().value).toBe('25');
    });

    it('goes to min with Home when there are min and max', async () => {
      await mount(field({ value: '5', host: 'locale="nl-BE" min="1" max="10"' }), 'artui-number-field');

      await press('Home');

      expect(getInput().value).toBe('1');
    });

    it('goes to max with End when there are min and max', async () => {
      await mount(field({ value: '5', host: 'locale="nl-BE" min="1" max="10"' }), 'artui-number-field');

      await press('End');

      expect(getInput().value).toBe('10');
    });

    it('leaves Home to the caret without max', async () => {
      await mount(field({ value: '5', host: 'locale="nl-BE" min="1"' }), 'artui-number-field');

      const event = await press('Home');

      expect(event.defaultPrevented).toBe(false);
    });

    it('stops at max', async () => {
      await mount(field({ value: '10', host: 'locale="nl-BE" max="10"' }), 'artui-number-field');

      await press('ArrowUp');

      expect(getInput().value).toBe('10');
    });

    it('starts an empty field at 0', async () => {
      await mount(field(), 'artui-number-field');

      await press('ArrowUp');

      expect(getInput().value).toBe('0');
    });

    it('leaves text that is not a number alone', async () => {
      await mount(field(), 'artui-number-field');
      await type('abc');

      await press('ArrowUp');

      expect(getInput().value).toBe('abc');
    });

    it('does not step a read-only field', async () => {
      await mount(field({ value: '2', input: 'readonly' }), 'artui-number-field');

      await press('ArrowUp');

      expect(getInput().value).toBe('2');
    });

    it('leaves Shift+ArrowUp to text selection', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');

      await press('ArrowUp', { shiftKey: true });

      expect(getInput().value).toBe('2');
    });

    it('fires the input event when it steps', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');
      const listener = vi.fn();
      getInput().addEventListener('input', listener);

      await press('ArrowUp');

      expect(listener).toHaveBeenCalledOnce();
    });

    it('fires artui-change with the stepped number', async () => {
      await mount(field({ value: '2' }), 'artui-number-field');
      const listener = vi.fn();
      getHost().addEventListener('artui-change', listener);

      await press('ArrowUp');

      expect(listener.mock.calls[0]?.[0].detail).toEqual({ value: 3 });
    });
  });

  describe('step buttons', () => {
    it('adds a decrease and an increase button with step-buttons', async () => {
      await mount(field({ host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');

      expect(getHost().querySelectorAll('button')).toHaveLength(2);
    });

    it('names an added button after the field', async () => {
      await mount(field({ host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');

      expect(getButton('increment')).toHaveAccessibleName('Increase Quantity');
    });

    it('names an added button with decrease-label', async () => {
      await mount(field({ host: 'locale="nl-BE" step-buttons decrease-label="Minder"' }), 'artui-number-field');

      expect(getButton('decrement')).toHaveAccessibleName('Minder Quantity');
    });

    it('keeps the buttons out of the tab order, as the arrow keys step', async () => {
      await mount(field({ host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');

      expect(getButton('increment')).toHaveAttribute('tabindex', '-1');
    });

    it('steps up when the increase button is pressed', async () => {
      await mount(field({ value: '2', host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');

      getButton('increment').click();
      await flush();

      expect(getInput().value).toBe('3');
    });

    it('steps down when the decrease button is pressed', async () => {
      await mount(field({ value: '2', host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');

      getButton('decrement').click();
      await flush();

      expect(getInput().value).toBe('1');
    });

    it('disables the decrease button at min', async () => {
      await mount(field({ value: '0', host: 'locale="nl-BE" min="0" step-buttons' }), 'artui-number-field');

      expect(getButton('decrement')).toBeDisabled();
    });

    it('disables the increase button at max', async () => {
      await mount(field({ value: '10', host: 'locale="nl-BE" max="10" step-buttons' }), 'artui-number-field');

      expect(getButton('increment')).toBeDisabled();
    });

    it('disables the buttons of a disabled input', async () => {
      await mount(field({ value: '2', input: 'disabled', host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');

      expect(getButton('increment')).toBeDisabled();
    });

    it('moves focus to the input when a focused button is disabled at the limit', async () => {
      await mount(field({ value: '9', host: 'locale="nl-BE" max="10" step-buttons' }), 'artui-number-field');
      getButton('increment').focus();

      getButton('increment').click();
      await flush();

      expect(document.activeElement).toBe(getInput());
    });

    it('keeps focus in the input when a mouse presses a button', async () => {
      await mount(field({ host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');
      const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' });

      getButton('increment').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('announces the new value when focus is not in the input', async () => {
      await mount(field({ value: '2', host: 'locale="nl-BE" step-buttons' }), 'artui-number-field');
      getButton('increment').focus();

      getButton('increment').click();
      await flush();

      expect(getLiveRegion()).toHaveTextContent('3');
    });

    it('uses buttons already in the markup', async () => {
      await mount(
        field({
          host: 'locale="nl-BE" step-buttons',
          after: '<button type="button" data-artui-decrement aria-label="Fewer">-</button><button type="button" data-artui-increment aria-label="More">+</button>',
        }),
        'artui-number-field',
      );

      expect(getHost().querySelectorAll('button')).toHaveLength(2);
    });
  });

  describe('validation', () => {
    it('shows nothing while the user is still typing', async () => {
      await mount(field(), 'artui-number-field');

      await type('abc');

      expect(getErrorMessage()).toBeEmptyDOMElement();
    });

    it('says what to type once the user leaves text that is not a number', async () => {
      await mount(field(), 'artui-number-field');

      await type('abc');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Enter a number, such as 12.');
    });

    it('shows an example with the decimal separator of the locale for a decimal step', async () => {
      await mount(field({ host: 'locale="nl-BE" step="0.1"' }), 'artui-number-field');

      await type('abc');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Enter a number, such as 1,5.');
    });

    it('says the lowest number below min', async () => {
      await mount(field({ host: 'locale="nl-BE" min="1"' }), 'artui-number-field');

      await type('0');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Enter 1 or more.');
    });

    it('writes the numbers in a message without padding them to the step', async () => {
      await mount(field({ host: 'locale="nl-BE" max="30" step="0.5"' }), 'artui-number-field');

      await type('40');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Enter 30 or less.');
    });

    it('says the highest number above max, with the unit', async () => {
      await mount(field({ host: 'locale="nl-BE" max="10"', after: '<span data-artui-unit>kg</span>' }), 'artui-number-field');

      await type('12');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Enter 10 kg or less.');
    });

    it('suggests the two nearest steps for a number between them', async () => {
      await mount(field({ host: 'locale="nl-BE" step="5"' }), 'artui-number-field');

      await type('7');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Enter 5 or 10.');
    });

    it('uses a message from the page, with its tokens filled in', async () => {
      await mount(field({ host: 'locale="nl-BE" max="10" range-overflow-message="Hoogstens {max}."' }), 'artui-number-field');

      await type('12');
      await commit();

      expect(getErrorMessage()).toHaveTextContent('Hoogstens 10.');
    });

    it('marks the input invalid while the error shows', async () => {
      await mount(field(), 'artui-number-field');

      await type('abc');
      await commit();

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('describes the input with the error while it shows', async () => {
      await mount(field(), 'artui-number-field');

      await type('abc');
      await commit();

      expect(getInput()).toHaveAttribute('aria-describedby', 'qty-hint qty-error');
    });

    it('marks the input valid before the user has done anything', async () => {
      await mount(field({ input: 'required' }), 'artui-number-field');

      expect(getInput()).toHaveAttribute('aria-invalid', 'false');
    });

    it('clears the error as soon as the text is valid again', async () => {
      await mount(field(), 'artui-number-field');
      await type('abc');
      await commit();

      await type('4');

      expect(getErrorMessage()).toBeEmptyDOMElement();
    });

    it('makes the form invalid while the text is not a number', async () => {
      await mount(form(field()), 'artui-number-field');

      await type('abc');

      expect(getInput().checkValidity()).toBe(false);
    });

    it('makes the form invalid below min', async () => {
      await mount(form(field({ host: 'locale="nl-BE" min="1"' })), 'artui-number-field');

      await type('0');

      expect(getInput().validity.customError).toBe(true);
    });

    it('shows its own message instead of the browser bubble on submit', async () => {
      await mount(form(field({ input: 'required' })), 'artui-number-field');
      const event = new Event('invalid', { cancelable: true });

      getInput().dispatchEvent(event);
      await flush();

      expect(event.defaultPrevented).toBe(true);
    });

    it('says a number is needed after a submit with a required field empty', async () => {
      await mount(form(field({ input: 'required' })), 'artui-number-field');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(getErrorMessage()).toHaveTextContent('Enter a number.');
    });

    it('focuses the field after a failed submit', async () => {
      await mount(form(field({ input: 'required' })), 'artui-number-field');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(document.activeElement).toBe(getInput());
    });

    it('leaves focus to an error summary inside the form', async () => {
      await mount(form(`<artui-error-summary></artui-error-summary>${field({ input: 'required' })}`), 'artui-number-field');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(document.activeElement).not.toBe(getInput());
    });

    it('says a number is needed with value-missing-message', async () => {
      await mount(form(field({ input: 'required', host: 'locale="nl-BE" value-missing-message="Vul een aantal in."' })), 'artui-number-field');

      getInput().dispatchEvent(new Event('invalid', { cancelable: true }));
      await flush();

      expect(getErrorMessage()).toHaveTextContent('Vul een aantal in.');
    });

    it('lets an error from the app on the field win', async () => {
      await mount(field(), 'artui-number-field');
      await type('abc');
      await commit();

      document.querySelector('artui-field')?.setAttribute('error', 'Not in stock.');
      await flush();

      expect(getErrorMessage()).toHaveTextContent('Not in stock.');
    });

    it('announces an error that appears when the user leaves the field, with the label', async () => {
      vi.useFakeTimers();
      await mountWithFakeTimers(field());
      const input = getInput();
      input.focus();
      input.value = 'abc';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.dispatchEvent(new Event('change', { bubbles: true }));
      input.blur();

      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion('artui-field')).toHaveTextContent('Quantity: Enter a number, such as 12.');
    });
  });

  describe('forms', () => {
    it('submits the number as a plain number', async () => {
      await mount(form(field({ host: 'locale="nl-BE" step="0.5"' })), 'artui-number-field');

      await type('1.234,5');

      expect(getSubmittedData().get('qty')).toBe('1234.5');
    });

    it('submits text that is not a number as typed', async () => {
      await mount(form(field()), 'artui-number-field');

      await type('abc');

      expect(getSubmittedData().get('qty')).toBe('abc');
    });

    it('writes the default value in the locale again after a reset', async () => {
      await mount(form(field({ value: '1.5', host: 'locale="nl-BE" step="0.5"' })), 'artui-number-field');
      await type('4');

      (document.querySelector('form') as HTMLFormElement).reset();
      await new Promise((resolve) => setTimeout(resolve, 10));

      expect(getInput().value).toBe('1,5');
    });
  });

  describe('development checks', () => {
    it('reports nothing for a correct field', async () => {
      const host = await mount(field({ value: '2', host: 'locale="nl-BE" min="0" max="10" step-buttons' }), 'artui-number-field');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a field without an input', async () => {
      const host = await mount(field({ inner: '' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toBe('It needs an <input> inside it.');
    });

    it('reports two inputs', async () => {
      const host = await mount(field({ after: '<input aria-label="Other">' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toBe('It holds one input. Give each number its own <artui-number-field>.');
    });

    it('reports an input of type number', async () => {
      const host = await mount(field({ input: 'type="number"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('Leave out type="number"');
    });

    it('reports an input without a name', async () => {
      const host = await mount(field({ texts: '' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toBe('The input has no accessible name. Add a <label>, aria-label or aria-labelledby.');
    });

    it('reports min on the input, where a text input ignores it', async () => {
      const host = await mount(field({ input: 'min="0"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('Put min on <artui-number-field>');
    });

    it('reports min above max', async () => {
      const host = await mount(field({ host: 'locale="nl-BE" min="10" max="1"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toBe('min (10) is above max (1). Swap them.');
    });

    it('reports a step of 0', async () => {
      const host = await mount(field({ host: 'locale="nl-BE" step="0"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('step="0" is not a number above 0.');
    });

    it('reports a large-step that is not a whole number of steps', async () => {
      const host = await mount(field({ host: 'locale="nl-BE" step="2" large-step="5"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('large-step="5" is not a whole number of steps');
    });

    it('reports an authored value between two steps', async () => {
      const host = await mount(field({ value: '7', host: 'locale="nl-BE" step="5"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('The value 7 is not a whole number of steps');
    });

    it('reports an authored value outside min and max', async () => {
      const host = await mount(field({ value: '12', host: 'locale="nl-BE" max="10"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toBe('The value 12 is outside min and max. Use a value from min to max.');
    });

    it('reports a value attribute that is not a number', async () => {
      const host = await mount(field({ host: 'locale="nl-BE" value="ten"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('value="ten" is not a number');
    });

    it('reports an invalid locale', async () => {
      const host = await mount(field({ host: 'locale="dutch_belgium"' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('locale="dutch_belgium" is not a valid BCP-47 language tag');
    });

    it('reports a label inside it, which belongs in the field', async () => {
      const host = await mount(field({ texts: ERROR_MESSAGE, inner: `${LABEL}<input id="qty">` }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('Move them into the <artui-field> around it');
    });

    it('reports a hint inside it, which belongs in the field', async () => {
      const host = await mount(field({ after: '<p data-artui-hint>Per box.</p>' }), 'artui-number-field');

      expect(host.getAttribute(ERROR)).toContain('Move them into the <artui-field> around it');
    });

    it('reports a number field outside <artui-field>', async () => {
      const host = await mount(
        `${LABEL}<artui-number-field locale="nl-BE"><input id="qty" name="qty"></artui-number-field>`,
        'artui-number-field',
      );

      expect(host.getAttribute(ERROR)).toContain('It needs an <artui-field> around it');
    });

    it('reports a step button without a name', async () => {
      const host = await mount(
        field({ after: '<button type="button" data-artui-increment></button>' }),
        'artui-number-field',
      );

      expect(host.getAttribute(ERROR)).toBe('The increase button has no accessible name. Add text, aria-label or aria-labelledby.');
    });
  });
});
