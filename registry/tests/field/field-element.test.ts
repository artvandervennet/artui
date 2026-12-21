import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/field/field-element';
import '../../components/datepicker/datepicker-element';
import '../../components/file-upload/file-upload-element';
import '../../components/number-field/number-field-element';
import '../../components/password/password-element';
import { createFile, installFileListShim, pick } from '../file-upload/file-list-shim';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';
const LABEL = '<label for="email">Email</label>';
const HINT = '<p id="email-hint" data-artui-hint>We only use it to send the receipt.</p>';
const INPUT = '<input id="email" name="email" type="email" autocomplete="email">';
const REQUIRED_INPUT = '<input id="email" name="email" type="email" autocomplete="email" required>';
const ERROR_MESSAGE = '<p id="email-error" data-artui-error-message></p>';

function field(inner = `${LABEL}${ERROR_MESSAGE}${INPUT}`, host = ''): string {
  return `<artui-field ${host}>${inner}</artui-field>`;
}

function form(inner: string, attributes = ''): string {
  return `<form ${attributes}>${inner}<button type="submit" id="submit">Send</button></form>`;
}

function getInput(id = 'email'): HTMLInputElement {
  return document.getElementById(id) as HTMLInputElement;
}

function getErrorMessage(host: Element): HTMLElement {
  return host.querySelector('[data-artui-error-message]') as HTMLElement;
}

function getLiveRegion(host: Element): Element {
  return host.shadowRoot?.querySelector('[role="status"]') as Element;
}

function getCounter(host: Element): HTMLElement {
  return host.shadowRoot?.querySelector('[part="counter"]') as HTMLElement;
}

async function type(input: HTMLInputElement | HTMLTextAreaElement, value: string): Promise<void> {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await flush();
}

async function leave(input: HTMLElement): Promise<void> {
  input.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
  input.blur();
  await flush();
}

async function submit(formElement: HTMLFormElement): Promise<SubmitEvent | null> {
  let submitted: SubmitEvent | null = null;
  formElement.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted = event as SubmitEvent;
  });
  formElement.requestSubmit();
  await flush();
  return submitted;
}

describe('<artui-field>', () => {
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

  describe('wiring', () => {
    it('names the control after the label', async () => {
      await mount(field(), 'artui-field');

      expect(getInput()).toHaveAccessibleName('Email');
    });

    it('points a label without for at the control', async () => {
      await mount(field('<label>Email</label><input name="email" type="email" autocomplete="email">'), 'artui-field');

      expect(document.querySelector('input')).toHaveAccessibleName('Email');
    });

    it('gives a control without id the id the label points at', async () => {
      await mount(field('<label for="given">Email</label><input type="email" autocomplete="email">'), 'artui-field');

      expect(document.querySelector('input')).toHaveAttribute('id', 'given');
    });

    it('describes the control with the hint', async () => {
      await mount(field(`${LABEL}${HINT}${ERROR_MESSAGE}${INPUT}`), 'artui-field');

      expect(getInput()).toHaveAccessibleDescription('We only use it to send the receipt.');
    });

    it('gives a hint without id an id', async () => {
      await mount(field(`${LABEL}<p data-artui-hint>Hint</p>${INPUT}`), 'artui-field');

      expect(document.querySelector('[data-artui-hint]')?.id).not.toBe('');
    });

    it('keeps the ids the author put in aria-describedby', async () => {
      await mount(
        `<p id="own">Own note.</p>${field(`${LABEL}${HINT}<input id="email" type="email" autocomplete="email" aria-describedby="own">`)}`,
        'artui-field',
      );

      expect(getInput()).toHaveAttribute('aria-describedby', 'own email-hint');
    });

    it('leaves the error message out of aria-describedby while it is empty', async () => {
      await mount(field(), 'artui-field');

      expect(getInput()).not.toHaveAttribute('aria-describedby');
    });

    it('marks the control valid while there is no error', async () => {
      await mount(field(), 'artui-field');

      expect(getInput()).toHaveAttribute('aria-invalid', 'false');
    });

    it('leaves aria-required off a required control', async () => {
      await mount(field(`${LABEL}${REQUIRED_INPUT}`), 'artui-field');

      expect(getInput()).not.toHaveAttribute('aria-required');
    });

    it('adds an empty error message when there is none', async () => {
      const host = await mount(field(`${LABEL}${INPUT}`), 'artui-field');

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });

    it('adds a missing error message between the hint and the control', async () => {
      const host = await mount(field(`${LABEL}${HINT}${INPUT}`), 'artui-field');

      expect([...host.children].map((child) => child.localName)).toEqual(['label', 'p', 'p', 'input']);
    });

    it('adds a missing error message before the wrapper that holds the control', async () => {
      const host = await mount(field(`${LABEL}<div class="field-row">${INPUT}<button type="submit">Send</button></div>`), 'artui-field');

      expect(host.querySelector('.field-row')?.previousElementSibling).toBe(getErrorMessage(host));
    });

    it('adds a missing error message after a label that wraps the control', async () => {
      const host = await mount(field('<label>Email <input type="email" autocomplete="email"></label>'), 'artui-field');

      expect(host.querySelector('label')?.nextElementSibling).toBe(getErrorMessage(host));
    });

    it('leaves an error message the author wrote where it is', async () => {
      const host = await mount(field(`${LABEL}${INPUT}${ERROR_MESSAGE}`), 'artui-field');

      expect(host.lastElementChild).toBe(getErrorMessage(host));
    });

    it('finds a control inside a wrapper, next to a button', async () => {
      await mount(
        field(`${LABEL}${ERROR_MESSAGE}<div class="field-row">${INPUT}<button type="submit">Send</button></div>`),
        'artui-field',
      );

      expect(getInput()).toHaveAccessibleName('Email');
    });

    it('names the input of an <artui-password> it wraps, without a report from either', async () => {
      await mount(
        field(
          '<label for="pw">Password</label><artui-password><input id="pw" type="password" autocomplete="current-password"></artui-password>',
        ),
        'artui-field',
      );

      expect(document.querySelectorAll(`[${ERROR}]`)).toHaveLength(0);
    });

    it('writes nothing to the control while the layer is hydrating', async () => {
      await mount(field(`<label for="x">Email</label><input type="email" autocomplete="email">`, 'data-artui-hydrating'), 'artui-field');

      expect(document.querySelector('input')).not.toHaveAttribute('id');
    });

    it('wires the control once the layer has hydrated', async () => {
      const host = await mount(
        field(`<label for="x">Email</label><input type="email" autocomplete="email">`, 'data-artui-hydrating'),
        'artui-field',
      );

      host.removeAttribute('data-artui-hydrating');
      await flush();

      expect(document.querySelector('input')).toHaveAttribute('id', 'x');
    });
  });

  describe('an error the app sets', () => {
    it('shows the error attribute in the error message', async () => {
      const host = await mount(field(undefined, 'error="This address is already registered."'), 'artui-field');

      expect(getErrorMessage(host)).toHaveTextContent('This address is already registered.');
    });

    it('marks the control invalid while the error attribute is set', async () => {
      await mount(field(undefined, 'error="This address is already registered."'), 'artui-field');

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('describes the control with the hint first, then the error', async () => {
      await mount(field(`${LABEL}${HINT}${ERROR_MESSAGE}${INPUT}`, 'error="Taken."'), 'artui-field');

      expect(getInput()).toHaveAttribute('aria-describedby', 'email-hint email-error');
    });

    it('marks the control invalid in the same task the error attribute is set', async () => {
      const host = await mount(field(), 'artui-field');

      host.setAttribute('error', 'Taken.');

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('clears the error when the error attribute goes', async () => {
      const host = await mount(field(undefined, 'error="Taken."'), 'artui-field');

      host.removeAttribute('error');
      await flush();

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });

    it('treats text the author wrote in the error message as the error', async () => {
      await mount(field(`${LABEL}<p id="email-error" data-artui-error-message>Taken.</p>${INPUT}`), 'artui-field');

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('marks the control valid again when the author empties the error message', async () => {
      const host = await mount(field(`${LABEL}<p id="email-error" data-artui-error-message>Taken.</p>${INPUT}`), 'artui-field');

      getErrorMessage(host).textContent = '';
      await flush();

      expect(getInput()).toHaveAttribute('aria-invalid', 'false');
    });

    it('announces an error that appears later, with the label', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(field());

      host.setAttribute('error', 'Taken.');
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toHaveTextContent('Email: Taken.');
    });

    it('does not announce an error the page loads with', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(field(undefined, 'error="Taken."'));

      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toBeEmptyDOMElement();
    });

    it('does not announce an error when focus moves to an invalid control first', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(field());

      host.setAttribute('error', 'Taken.');
      getInput().focus();
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toBeEmptyDOMElement();
    });

    it('does not make the error message itself a live region', async () => {
      const host = await mount(field(undefined, 'error="Taken."'), 'artui-field');

      expect(getErrorMessage(host)).not.toHaveAttribute('aria-live');
    });
    // jsdom has no layout: the box of the control the user is in is given, as
    // a browser would report it before and after the error appears above it.
    function stubFocusedControl(boxes: ReadonlyArray<{ top: number; bottom: number }>): HTMLInputElement {
      const other = document.getElementById('other') as HTMLInputElement;
      const getBox = vi.spyOn(other, 'getBoundingClientRect');
      for (const box of boxes) getBox.mockReturnValueOnce(DOMRect.fromRect({ y: box.top, height: box.bottom - box.top }));
      other.scrollIntoView = vi.fn();
      other.focus();
      return other;
    }

    it('scrolls the control the user is in back into view when the error pushes it off screen', async () => {
      const host = await mount(`${field()}<input id="other" name="query">`, 'artui-field');
      const other = stubFocusedControl([{ top: 720, bottom: 760 }, { top: 750, bottom: 790 + window.innerHeight }]);

      host.setAttribute('error', 'Taken.');

      expect(other.scrollIntoView).toHaveBeenCalledWith({ block: 'nearest' });
    });

    it('does not scroll when the control the user is in stays in view', async () => {
      const host = await mount(`${field()}<input id="other" name="query">`, 'artui-field');
      const other = stubFocusedControl([{ top: 100, bottom: 140 }, { top: 130, bottom: 170 }]);

      host.setAttribute('error', 'Taken.');

      expect(other.scrollIntoView).not.toHaveBeenCalled();
    });
  });

  describe('native validation with the validation attribute', () => {
    const VALIDATED = field(`${LABEL}${ERROR_MESSAGE}${REQUIRED_INPUT}`, 'validation value-missing-message="Enter your email address." type-mismatch-message="Enter an email address like name@example.com."');

    it('shows no error while the user types a first value', async () => {
      const host = await mount(VALIDATED, 'artui-field');

      await type(getInput(), 'name@');

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });

    it('shows no error when the user tabs through without typing', async () => {
      const host = await mount(VALIDATED, 'artui-field');

      getInput().focus();
      await leave(getInput());

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });

    it('shows the message for the failed check when the user leaves the field', async () => {
      const host = await mount(VALIDATED, 'artui-field');

      await type(getInput(), 'name@');
      await leave(getInput());

      expect(getErrorMessage(host)).toHaveTextContent('Enter an email address like name@example.com.');
    });

    it('marks the control invalid when the user leaves it invalid', async () => {
      await mount(VALIDATED, 'artui-field');

      await type(getInput(), 'name@');
      await leave(getInput());

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('lists the error in aria-describedby once it shows', async () => {
      await mount(VALIDATED, 'artui-field');

      await type(getInput(), 'name@');
      await leave(getInput());

      expect(getInput()).toHaveAttribute('aria-describedby', 'email-error');
    });

    it('shows the error after the user empties a required field and leaves', async () => {
      const host = await mount(VALIDATED, 'artui-field');

      await type(getInput(), 'a');
      await type(getInput(), '');
      await leave(getInput());

      expect(getErrorMessage(host)).toHaveTextContent('Enter your email address.');
    });

    it('clears the error as soon as the value is valid', async () => {
      const host = await mount(VALIDATED, 'artui-field');
      await type(getInput(), 'name@');
      await leave(getInput());

      await type(getInput(), 'name@example.com');

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });

    it('updates the message while the user corrects the value', async () => {
      const host = await mount(VALIDATED, 'artui-field');
      await type(getInput(), 'a');
      await type(getInput(), '');
      await leave(getInput());

      await type(getInput(), 'name@');

      expect(getErrorMessage(host)).toHaveTextContent('Enter an email address like name@example.com.');
    });

    it('waits for the user to leave again once a corrected value breaks again', async () => {
      const host = await mount(VALIDATED, 'artui-field');
      await type(getInput(), 'name@');
      await leave(getInput());
      await type(getInput(), 'name@example.com');

      await type(getInput(), 'name@');

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });

    it('falls back to the browser message for a check without its own message', async () => {
      const host = await mount(field(`${LABEL}${ERROR_MESSAGE}${INPUT}`, 'validation'), 'artui-field');
      getInput().setCustomValidity('Use your work address.');

      await type(getInput(), 'name@example.com');
      await leave(getInput());

      expect(getErrorMessage(host)).toHaveTextContent('Use your work address.');
    });

    it('announces the error when the user leaves the field', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(VALIDATED);

      await typeWithFakeTimers(getInput(), 'name@');
      getInput().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toHaveTextContent('Email: Enter an email address like name@example.com.');
    });

    it('does not announce the message while the user corrects the value', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(VALIDATED);
      await typeWithFakeTimers(getInput(), 'a');
      await typeWithFakeTimers(getInput(), '');
      getInput().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      await vi.advanceTimersByTimeAsync(600);

      await typeWithFakeTimers(getInput(), 'name@');
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toHaveTextContent('Email: Enter your email address.');
    });

    it('leaves the browser bubble alone without the validation attribute', async () => {
      await mount(form(field(`${LABEL}${ERROR_MESSAGE}${REQUIRED_INPUT}`)), 'artui-field');
      const invalid = new Event('invalid', { cancelable: true });

      getInput().dispatchEvent(invalid);

      expect(invalid.defaultPrevented).toBe(false);
    });

    it('replaces the browser bubble with the message on a failed submit', async () => {
      await mount(form(VALIDATED), 'artui-field');
      const invalid = new Event('invalid', { cancelable: true });

      getInput().dispatchEvent(invalid);

      expect(invalid.defaultPrevented).toBe(true);
    });

    it('shows the message of an untouched field on a failed submit', async () => {
      const host = await mount(form(VALIDATED), 'artui-field');

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getErrorMessage(host)).toHaveTextContent('Enter your email address.');
    });

    it('does not announce the error of a failed submit', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(form(VALIDATED));

      (document.querySelector('form') as HTMLFormElement).requestSubmit();
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toBeEmptyDOMElement();
    });

    it('focuses the first invalid control of the form on a failed submit', async () => {
      await mount(
        form(`${fieldFor('name', 'validation')}${fieldFor('city', 'validation')}`),
        'artui-field',
      );

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getInput('name')).toHaveFocus();
    });

    it('leaves focus to an error summary inside the form', async () => {
      await mount(form(`<artui-error-summary></artui-error-summary>${fieldFor('name', 'validation')}`), 'artui-field');

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getInput('name')).not.toHaveFocus();
    });

    it('leaves focus to an error summary that names the form', async () => {
      await mount(
        `<artui-error-summary for="signup"></artui-error-summary>${form(fieldFor('name', 'validation'), 'id="signup"')}`,
        'artui-field',
      );

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getInput('name')).not.toHaveFocus();
    });

    it('focuses the first invalid control, not an earlier valid one', async () => {
      await mount(form(`${fieldFor('name', 'validation')}${fieldFor('city', 'validation')}`), 'artui-field');
      getInput('name').value = 'Ada';

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getInput('city')).toHaveFocus();
    });

    it('stops the submit of a novalidate form while a control is invalid', async () => {
      await mount(form(VALIDATED, 'novalidate'), 'artui-field');

      const submitted = await submit(document.querySelector('form') as HTMLFormElement);

      expect(submitted).toBeNull();
    });

    it('focuses the first invalid control of a novalidate form', async () => {
      await mount(form(`${fieldFor('name', 'validation')}${fieldFor('city', 'validation')}`, 'novalidate'), 'artui-field');

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getInput('name')).toHaveFocus();
    });

    it('lets a novalidate form submit once every control is valid', async () => {
      await mount(form(VALIDATED, 'novalidate'), 'artui-field');
      getInput().value = 'name@example.com';

      const submitted = await submit(document.querySelector('form') as HTMLFormElement);

      expect(submitted).not.toBeNull();
    });

    it('lets a formnovalidate button submit an invalid novalidate form', async () => {
      await mount(form(`${VALIDATED}<button type="submit" id="draft" formnovalidate>Save draft</button>`, 'novalidate'), 'artui-field');
      const formElement = document.querySelector('form') as HTMLFormElement;
      let submitted = false;
      formElement.addEventListener('submit', (event) => {
        event.preventDefault();
        submitted = true;
      });

      formElement.requestSubmit(document.getElementById('draft') as HTMLButtonElement);
      await flush();

      expect(submitted).toBe(true);
    });

    it('lets an app error win over the native message', async () => {
      const host = await mount(VALIDATED, 'artui-field');
      await type(getInput(), 'name@');
      await leave(getInput());

      host.setAttribute('error', 'This address is blocked.');
      await flush();

      expect(getErrorMessage(host)).toHaveTextContent('This address is blocked.');
    });

    it('clears the native message when the form is reset', async () => {
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(form(VALIDATED));
      (document.querySelector('form') as HTMLFormElement).requestSubmit();
      await vi.advanceTimersByTimeAsync(0);

      (document.querySelector('form') as HTMLFormElement).reset();
      await vi.advanceTimersByTimeAsync(10);

      expect(getErrorMessage(host)).toBeEmptyDOMElement();
    });
  });

  describe('a control that a component checks in script', () => {
    const NUMBER_FIELD = field(
      `<label for="qty">Quantity</label>${ERROR_MESSAGE}<artui-number-field locale="en" min="1"><input id="qty" name="qty"></artui-number-field>`,
    );
    const FILE_UPLOAD = field(
      `<label for="docs">Documents</label><p data-artui-hint>PDF</p>${ERROR_MESSAGE}<artui-file-upload><input id="docs" name="docs" type="file" accept=".pdf"></artui-file-upload>`,
    );

    it('shows the component message when the user leaves the control, without the validation attribute', async () => {
      const host = await mount(NUMBER_FIELD, 'artui-field');
      await type(getInput('qty'), '0');

      await leave(getInput('qty'));

      expect(getErrorMessage(host)).toHaveTextContent('Enter 1 or more.');
    });

    it('marks the control invalid while the component message shows', async () => {
      await mount(NUMBER_FIELD, 'artui-field');
      await type(getInput('qty'), '0');

      await leave(getInput('qty'));

      expect(getInput('qty')).toHaveAttribute('aria-invalid', 'true');
    });

    it('replaces the browser bubble on a failed submit, without the validation attribute', async () => {
      await mount(form(NUMBER_FIELD), 'artui-field');
      await type(getInput('qty'), '0');
      const invalid = new Event('invalid', { cancelable: true });

      getInput('qty').dispatchEvent(invalid);

      expect(invalid.defaultPrevented).toBe(true);
    });

    it('focuses the control on a failed submit, without the validation attribute', async () => {
      await mount(form(NUMBER_FIELD), 'artui-field');
      await type(getInput('qty'), '0');
      getInput('qty').blur();

      await submit(document.querySelector('form') as HTMLFormElement);

      expect(getInput('qty')).toHaveFocus();
    });

    it('stops the submit of a novalidate form while the component finds an error', async () => {
      await mount(form(NUMBER_FIELD, 'novalidate'), 'artui-field');
      await type(getInput('qty'), '0');

      const submitted = await submit(document.querySelector('form') as HTMLFormElement);

      expect(submitted).toBeNull();
    });

    it('leaves announcing a file upload error to the file upload, which says it with the choice', async () => {
      installFileListShim();
      vi.useFakeTimers();
      const host = await mountWithFakeTimers(FILE_UPLOAD);

      pick(getInput('docs'), [createFile('notes.txt')]);
      await vi.advanceTimersByTimeAsync(600);

      expect(getLiveRegion(host)).toBeEmptyDOMElement();
    });
  });

  describe('character count', () => {
    const COUNTED = field(
      '<label for="bio">Bio</label><textarea id="bio" maxlength="10"></textarea>',
      'counter',
    );

    it('shows the count against maxlength', async () => {
      const host = await mount(COUNTED, 'artui-field');

      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abc');

      expect(getCounter(host)).toHaveTextContent('3/10');
    });

    it('formats the count with counter-text', async () => {
      const host = await mount(
        field('<label for="bio">Bio</label><textarea id="bio" maxlength="10"></textarea>', 'counter counter-text="{remaining} tekens over"'),
        'artui-field',
      );

      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abc');

      expect(getCounter(host)).toHaveTextContent('7 tekens over');
    });

    it('hides the count without the counter attribute', async () => {
      const host = await mount(field('<label for="bio">Bio</label><textarea id="bio" maxlength="10"></textarea>'), 'artui-field');

      expect(getCounter(host)).not.toBeVisible();
    });

    it('does not announce the count below the threshold', async () => {
      const host = await mount(COUNTED, 'artui-field');

      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abc');

      expect(getLiveRegion(host)).toBeEmptyDOMElement();
    });

    it('announces the characters left when the count nears maxlength', async () => {
      const host = await mount(COUNTED, 'artui-field');

      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abcdefgh');

      expect(getLiveRegion(host)).toHaveTextContent('2 characters left');
    });

    it('does not announce again on the next keystroke past the threshold', async () => {
      const host = await mount(COUNTED, 'artui-field');
      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abcdefgh');
      getLiveRegion(host).textContent = '';

      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abcdefghi');

      expect(getLiveRegion(host)).toBeEmptyDOMElement();
    });

    it('announces when the limit is reached', async () => {
      const host = await mount(COUNTED, 'artui-field');
      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abcdefgh');

      await type(document.getElementById('bio') as HTMLTextAreaElement, 'abcdefghij');

      expect(getLiveRegion(host)).toHaveTextContent('0 characters left');
    });
  });

  describe('development checks', () => {
    it('reports nothing for a correct field', async () => {
      const host = await mount(field(`${LABEL}${HINT}${ERROR_MESSAGE}${INPUT}`), 'artui-field');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a field without a control', async () => {
      const host = await mount(field(LABEL), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('form control');
    });

    it('reports a field with two controls', async () => {
      const host = await mount(field(`${LABEL}${INPUT}<input name="other" aria-label="Other">`), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('one control');
    });

    it('reports a radio group and points at fieldset', async () => {
      const host = await mount(
        field('<label for="a">Size</label><input type="radio" id="a" name="size"><input type="radio" name="size" aria-label="Large">'),
        'artui-field',
      );

      expect(host.getAttribute(ERROR)).toContain('<fieldset>');
    });

    it('accepts a single checkbox', async () => {
      const host = await mount(field('<input type="checkbox" id="terms" required><label for="terms">I accept the terms</label>'), 'artui-field');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a field without a label', async () => {
      const host = await mount(field(INPUT), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('<label>');
    });

    it('reports a placeholder used as the only label', async () => {
      const host = await mount(field('<input type="email" placeholder="Email" autocomplete="email">'), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('placeholder');
    });

    it('reports an empty label', async () => {
      const host = await mount(field(`<label for="email"> </label>${INPUT}`), 'artui-field');

      expect(host.hasAttribute(ERROR)).toBe(true);
    });

    it('reports a label that only says "Label"', async () => {
      const host = await mount(field(`<label for="email">Label</label>${INPUT}`), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('says nothing');
    });

    it('reports an aria-label that hides the label', async () => {
      const host = await mount(field(`${LABEL}<input id="email" type="email" autocomplete="email" aria-label="Mail">`), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('aria-label');
    });

    it('reports a label whose for points at another element', async () => {
      const host = await mount(field(`<label for="elsewhere">Email</label>${INPUT}`), 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('for="elsewhere"');
    });

    it('reports a hint whose id another element has too', async () => {
      const host = await mount(`<p id="email-hint">Other</p>${field(`${LABEL}${HINT}${INPUT}`)}`, 'artui-field');

      expect(host.getAttribute(ERROR)).toContain('id="email-hint"');
    });

    it('reports a field inside another field', async () => {
      await mount(field(`${LABEL}${INPUT}${field('<label for="x">X</label><input id="x">')}`), 'artui-field');

      expect(document.querySelectorAll('artui-field')[1]?.getAttribute(ERROR)).toContain('inside another');
    });

    it('reports two labels on the control', async () => {
      const host = await mount(
        field(
          '<label for="pw">Password</label><artui-password><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password"></artui-password>',
        ),
        'artui-field',
      );

      expect(host.getAttribute(ERROR)).toContain('two labels');
    });

    it('reports validation on a field around a datepicker', async () => {
      const host = await mount(
        field('<label for="day">Day</label><artui-datepicker><input id="day" type="date"></artui-datepicker>', 'validation'),
        'artui-field',
      );

      expect(host.getAttribute(ERROR)).toContain('datepicker');
    });

    it('points the label at a control that names itself with the label and keeps its own id', async () => {
      await mount(
        field(
          '<label id="day-label" for="unused">Day</label><artui-datepicker><input id="day" type="date" aria-labelledby="day-label"></artui-datepicker>',
        ),
        'artui-field',
      );

      expect(document.getElementById('day-label')).toHaveAttribute('for', 'day');
    });

    it('does not report a label for that the field corrected itself', async () => {
      const host = await mount(
        field(
          '<label id="day-label" for="unused">Day</label><artui-datepicker><input id="day" type="date" aria-labelledby="day-label"></artui-datepicker>',
        ),
        'artui-field',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('leaves aria-invalid of a datepicker input to the datepicker', async () => {
      await mount(
        field('<label for="day">Day</label><artui-datepicker><input id="day" type="date"></artui-datepicker>', 'error="Pick a weekday."'),
        'artui-field',
      );
      await flush();

      expect(getInput('day')).toHaveAttribute('aria-invalid', 'false');
    });

    it('warns about an email input without autocomplete', async () => {
      await mount(field(`${LABEL}<input id="email" type="email">`), 'artui-field');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('autocomplete="email"'));
    });

    it('warns about a postal code input found by its name', async () => {
      await mount(field('<label for="zip">Postcode</label><input id="zip" name="postal-code">'), 'artui-field');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('autocomplete="postal-code"'));
    });

    it('warns about an error message written after the control', async () => {
      await mount(field(`${LABEL}${INPUT}${ERROR_MESSAGE}`), 'artui-field');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.2]'));
    });

    it('does not warn about an error message after a label that wraps the control', async () => {
      await mount(field('<label>Search <input name="query"></label><p data-artui-error-message></p>'), 'artui-field');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('does not warn about an error message written before the control', async () => {
      await mount(field(), 'artui-field');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('does not warn about an input that is not personal data', async () => {
      await mount(field('<label for="q">Search</label><input id="q" name="query">'), 'artui-field');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('does not ask a file input for autocomplete', async () => {
      await mount(
        field('<label for="proof">Proof of address</label><input id="proof" type="file" name="address-proof">'),
        'artui-field',
      );

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});

function fieldFor(id: string, host: string): string {
  return `<artui-field ${host}><label for="${id}">${id}</label><p data-artui-error-message></p><input id="${id}" name="${id}" required></artui-field>`;
}

/** Mounts with fake timers on: `mount` waits for a timer that would never run. */
async function mountWithFakeTimers(html: string): Promise<HTMLElement> {
  document.body.innerHTML = html;
  await vi.advanceTimersByTimeAsync(0);
  return document.querySelector('artui-field') as HTMLElement;
}

async function typeWithFakeTimers(input: HTMLInputElement, value: string): Promise<void> {
  input.focus();
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
  await vi.advanceTimersByTimeAsync(0);
}
