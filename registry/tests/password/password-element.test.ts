import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/password/password-element';
import { flush, mount } from '../helpers';

import type { ArtuiPasswordElement } from '../../components/password/password-element';

const ERROR = 'data-artui-error';
const LABEL = '<label for="pw">Password</label>';
const INPUT = '<input id="pw" name="password" type="password" autocomplete="current-password">';

function page(host = '', inner = INPUT, before = LABEL): string {
  return `${before}<artui-password ${host}>${inner}</artui-password><button type="button" id="after">After</button>`;
}

function getInput(): HTMLInputElement {
  return document.getElementById('pw') as HTMLInputElement;
}

function getToggle(): HTMLButtonElement {
  return document.querySelector('artui-password > button') as HTMLButtonElement;
}

function getLiveRegion(host: Element): Element {
  return host.shadowRoot?.querySelector('[role="status"]') as Element;
}

function mouseDown(target: Element): PointerEvent {
  const event = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'mouse' });
  target.dispatchEvent(event);
  return event;
}

async function click(target: HTMLElement): Promise<void> {
  target.click();
  await flush();
}

/** Lets the announcement, written a microtask after the region is cleared, land. */
async function announced(host: Element): Promise<string> {
  await flush();
  return getLiveRegion(host).textContent ?? '';
}

describe('<artui-password>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('the toggle button', () => {
    it('adds a button after the input when there is none', async () => {
      await mount(page(), 'artui-password');

      expect(getInput().nextElementSibling).toBe(getToggle());
    });

    it('names the button it adds "Show password"', async () => {
      await mount(page(), 'artui-password');

      expect(getToggle()).toHaveAccessibleName('Show password');
    });

    it('names the button it adds after toggle-label', async () => {
      await mount(page('toggle-label="Wachtwoord tonen"'), 'artui-password');

      expect(getToggle()).toHaveAccessibleName('Wachtwoord tonen');
    });

    it('renames the button it added when toggle-label changes', async () => {
      const host = await mount(page(), 'artui-password');

      host.setAttribute('toggle-label', 'Mot de passe visible');
      await flush();

      expect(getToggle()).toHaveAccessibleName('Mot de passe visible');
    });

    it('makes the button it adds a plain button, not a submit button', async () => {
      await mount(`<form>${page()}</form>`, 'artui-password');

      expect(getToggle()).toHaveAttribute('type', 'button');
    });

    it('uses a button that is already there instead of adding one', async () => {
      await mount(page('', `${INPUT}<button type="button" aria-label="Toon wachtwoord"></button>`), 'artui-password');

      expect(document.querySelectorAll('artui-password > button')).toHaveLength(1);
    });

    it('leaves the name of a button that is already there alone', async () => {
      await mount(
        page('toggle-label="Ignored"', `${INPUT}<button type="button" aria-label="Toon wachtwoord"></button>`),
        'artui-password',
      );

      expect(getToggle()).toHaveAccessibleName('Toon wachtwoord');
    });

    it('starts out not pressed', async () => {
      await mount(page(), 'artui-password');

      expect(getToggle()).toHaveAttribute('aria-pressed', 'false');
    });

    it('adds the button again when it is connected again', async () => {
      const host = await mount(page(), 'artui-password');
      getToggle().remove();

      host.remove();
      document.body.append(host);
      await flush();

      expect(getToggle()).toBeInstanceOf(HTMLButtonElement);
    });
  });

  describe('showing and hiding', () => {
    it('shows the password when the button is pressed', async () => {
      await mount(page(), 'artui-password');

      await click(getToggle());

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('marks the button pressed while the password shows', async () => {
      await mount(page(), 'artui-password');

      await click(getToggle());

      expect(getToggle()).toHaveAttribute('aria-pressed', 'true');
    });

    it('hides the password when the button is pressed again', async () => {
      await mount(page(), 'artui-password');

      await click(getToggle());
      await click(getToggle());

      expect(getInput()).toHaveAttribute('type', 'password');
    });

    it('keeps the value when it shows the password', async () => {
      await mount(page(), 'artui-password');
      getInput().value = 'correct horse';

      await click(getToggle());

      expect(getInput()).toHaveValue('correct horse');
    });

    it('leaves autocomplete untouched while the password shows', async () => {
      await mount(page(), 'artui-password');

      await click(getToggle());

      expect(getInput()).toHaveAttribute('autocomplete', 'current-password');
    });

    it('shows the password through toggle(true)', async () => {
      const host = await mount<ArtuiPasswordElement>(page(), 'artui-password');

      host.toggle(true);

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('reports whether the password shows through shown', async () => {
      const host = await mount<ArtuiPasswordElement>(page(), 'artui-password');

      host.toggle();

      expect(host.shown).toBe(true);
    });

    it('fires artui-shown-change with the new state', async () => {
      const host = await mount(page(), 'artui-password');
      const listener = vi.fn();
      host.addEventListener('artui-shown-change', (event) => listener((event as CustomEvent).detail));

      await click(getToggle());

      expect(listener).toHaveBeenCalledWith({ shown: true });
    });

    it('fires artui-shown-change when a form submission hides the password', async () => {
      const host = await mount(`<form>${page()}</form>`, 'artui-password');
      await click(getToggle());
      const listener = vi.fn();
      host.addEventListener('artui-shown-change', (event) => listener((event as CustomEvent).detail));
      const form = document.querySelector('form') as HTMLFormElement;
      form.addEventListener('submit', (event) => event.preventDefault());

      form.requestSubmit();

      expect(listener).toHaveBeenCalledWith({ shown: false });
    });

    // React writes `type` on every render of an input.
    it('unpresses the button when other code sets the type back to password', async () => {
      await mount(page(), 'artui-password');
      await click(getToggle());

      getInput().type = 'password';
      await flush();

      expect(getToggle()).toHaveAttribute('aria-pressed', 'false');
    });

    it('switches an input that replaced the first one', async () => {
      await mount(page(), 'artui-password');
      getInput().replaceWith(Object.assign(document.createElement('input'), { id: 'pw', type: 'password' }));
      await flush();

      await click(getToggle());

      expect(getInput()).toHaveAttribute('type', 'text');
    });
  });

  describe('focus', () => {
    it('keeps focus in the field on a mouse press on the button', async () => {
      await mount(page(), 'artui-password');

      const event = mouseDown(getToggle());

      expect(event.defaultPrevented).toBe(true);
    });

    it('lets a touch press on the button behave as usual', async () => {
      await mount(page(), 'artui-password');

      const event = getToggle().dispatchEvent(
        new PointerEvent('pointerdown', { bubbles: true, cancelable: true, pointerType: 'touch' }),
      );

      expect(event).toBe(true);
    });

    it('lets a mouse press on the field itself place the caret', async () => {
      await mount(page(), 'artui-password');

      const event = mouseDown(getInput());

      expect(event.defaultPrevented).toBe(false);
    });

    it('puts the button after the field in the tab order', async () => {
      await mount(page(), 'artui-password');

      const order = [...document.querySelectorAll('input, button')].map((element) => element.id || element.localName);

      expect(order).toEqual(['pw', 'button', 'after']);
    });

    it('leaves focus on the button when the keyboard presses it', async () => {
      await mount(page(), 'artui-password');
      getToggle().focus();

      await click(getToggle());

      expect(document.activeElement).toBe(getToggle());
    });
  });

  describe('announcements', () => {
    it('announces that the password shows when focus is in the field', async () => {
      const host = await mount(page(), 'artui-password');
      getInput().focus();

      await click(getToggle());

      expect(await announced(host)).toBe('Password shown');
    });

    it('announces that the password is hidden again', async () => {
      const host = await mount(page(), 'artui-password');
      getInput().focus();

      await click(getToggle());
      await click(getToggle());

      expect(await announced(host)).toBe('Password hidden');
    });

    it('announces in the words of shown-message', async () => {
      const host = await mount(page('shown-message="Wachtwoord zichtbaar"'), 'artui-password');
      getInput().focus();

      await click(getToggle());

      expect(await announced(host)).toBe('Wachtwoord zichtbaar');
    });

    it('announces in the words of hidden-message', async () => {
      const host = await mount(page('hidden-message="Wachtwoord verborgen"'), 'artui-password');
      getInput().focus();

      await click(getToggle());
      await click(getToggle());

      expect(await announced(host)).toBe('Wachtwoord verborgen');
    });

    // The focused button already says "pressed" or "not pressed" itself.
    it('stays quiet when the focused button is pressed', async () => {
      const host = await mount(page(), 'artui-password');
      getToggle().focus();

      await click(getToggle());

      expect(await announced(host)).toBe('');
    });

    it('announces politely', async () => {
      const host = await mount(page(), 'artui-password');

      expect(getLiveRegion(host)).toHaveAttribute('aria-live', 'polite');
    });
  });

  describe('hiding the password again', () => {
    it('hides it when the form is submitted', async () => {
      await mount(`<form>${page()}</form>`, 'artui-password');
      await click(getToggle());
      const form = document.querySelector('form') as HTMLFormElement;
      form.addEventListener('submit', (event) => event.preventDefault());

      form.requestSubmit();

      expect(getInput()).toHaveAttribute('type', 'password');
    });

    it('hides it when a form it belongs to through the form attribute is submitted', async () => {
      await mount(
        `<form id="login"></form>${page('', '<input id="pw" type="password" form="login" autocomplete="current-password">')}`,
        'artui-password',
      );
      await click(getToggle());
      const form = document.getElementById('login') as HTMLFormElement;
      form.addEventListener('submit', (event) => event.preventDefault());

      form.requestSubmit();

      expect(getInput()).toHaveAttribute('type', 'password');
    });

    it('leaves it shown when another form is submitted', async () => {
      await mount(`<form id="other"></form><form>${page()}</form>`, 'artui-password');
      await click(getToggle());
      const other = document.getElementById('other') as HTMLFormElement;
      other.addEventListener('submit', (event) => event.preventDefault());

      other.requestSubmit();

      expect(getInput()).toHaveAttribute('type', 'text');
    });

    it('hides it on the input that is removed with the element', async () => {
      const host = await mount(page(), 'artui-password');
      await click(getToggle());
      const input = getInput();

      host.remove();

      expect(input).toHaveAttribute('type', 'password');
    });

    it('hides it when the input is disabled', async () => {
      await mount(page(), 'artui-password');
      await click(getToggle());

      getInput().disabled = true;
      await flush();

      expect(getInput()).toHaveAttribute('type', 'password');
    });
  });

  describe('disabled', () => {
    it('disables the button when the input is disabled', async () => {
      await mount(page('', '<input id="pw" type="password" autocomplete="current-password" disabled>'), 'artui-password');

      expect(getToggle()).toBeDisabled();
    });

    // jest-dom's toBeDisabled also counts the fieldset, so read the attribute.
    it('disables the button when a fieldset around it is disabled', async () => {
      await mount(`<fieldset disabled>${page()}</fieldset>`, 'artui-password');

      expect(getToggle()).toHaveAttribute('disabled');
    });

    it('disables the button when a fieldset around it is disabled later', async () => {
      await mount(`<fieldset><div>${page()}</div></fieldset>`, 'artui-password');

      (document.querySelector('fieldset') as HTMLFieldSetElement).disabled = true;
      await flush();

      expect(getToggle()).toHaveAttribute('disabled');
    });

    it('hides the password when a fieldset around it is disabled later', async () => {
      await mount(`<fieldset><div>${page()}</div></fieldset>`, 'artui-password');
      await click(getToggle());

      (document.querySelector('fieldset') as HTMLFieldSetElement).disabled = true;
      await flush();

      expect(getInput()).toHaveAttribute('type', 'password');
    });

    it('enables the button again when a fieldset around it is enabled', async () => {
      await mount(`<fieldset disabled>${page()}</fieldset>`, 'artui-password');

      (document.querySelector('fieldset') as HTMLFieldSetElement).disabled = false;
      await flush();

      expect(getToggle()).not.toHaveAttribute('disabled');
    });

    it('enables the button again when the input is enabled', async () => {
      await mount(page('', '<input id="pw" type="password" autocomplete="current-password" disabled>'), 'artui-password');

      getInput().disabled = false;
      await flush();

      expect(getToggle()).toBeEnabled();
    });

    // Showing a read-only password edits nothing, and the user may need to read it.
    it('keeps the button enabled for a read-only input', async () => {
      await mount(page('', '<input id="pw" type="password" autocomplete="current-password" readonly>'), 'artui-password');

      expect(getToggle()).toBeEnabled();
    });

    it('does not show the password of a disabled input through toggle()', async () => {
      const host = await mount<ArtuiPasswordElement>(
        page('', '<input id="pw" type="password" autocomplete="current-password" disabled>'),
        'artui-password',
      );

      host.toggle(true);

      expect(getInput()).toHaveAttribute('type', 'password');
    });
  });

  describe('misuse in development', () => {
    it('accepts a labelled password input', async () => {
      const host = await mount(page(), 'artui-password');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts an input named by aria-label', async () => {
      const input = '<input id="pw" type="password" autocomplete="new-password" aria-label="New password">';
      const host = await mount(page('', input, ''), 'artui-password');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts the input while the password shows', async () => {
      const host = await mount(page(), 'artui-password');

      await click(getToggle());

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without an input', async () => {
      const host = await mount('<artui-password></artui-password>', 'artui-password');

      expect(host).toHaveAttribute(ERROR, 'It needs an <input type="password"> inside it.');
    });

    it('reports a host with two inputs', async () => {
      const host = await mount(
        page('', `${INPUT}<input type="password" aria-label="Again" autocomplete="new-password">`),
        'artui-password',
      );

      expect(host).toHaveAttribute(ERROR, 'It wraps one password input. Give each <input type="password"> its own <artui-password>.');
    });

    it('reports an input that is not a password input', async () => {
      const host = await mount(page('', '<input id="pw" type="text" autocomplete="current-password">'), 'artui-password');

      expect(host).toHaveAttribute(
        ERROR,
        'The input has type="text". Use type="password": the element switches it to text only while the password shows.',
      );
    });

    it('reports an input without a name', async () => {
      const host = await mount(page('', INPUT, ''), 'artui-password');

      expect(host).toHaveAttribute(ERROR, 'The password input has no accessible name. Add a <label>, aria-label or aria-labelledby.');
    });

    it('reports an input named by a placeholder', async () => {
      const host = await mount(page('', INPUT, '<label for="pw">Icon</label>'), 'artui-password');

      expect(host).toHaveAttribute(
        ERROR,
        'The password input is named "Icon" by its <label>, which says nothing. Write a name that says what it is for.',
      );
    });

    it('reports a <label> wrapped around the element', async () => {
      const host = await mount(
        `<label>Password ${page('', INPUT, '')}</label>`,
        'artui-password',
      );

      expect(host).toHaveAttribute(
        ERROR,
        'A <label> wraps the show-password button, so the input is named after the button too. Put the <label> before <artui-password> and point its for at the input\'s id.',
      );
    });

    it('reports a button without a name', async () => {
      const host = await mount(page('', `${INPUT}<button type="button"></button>`), 'artui-password');

      expect(host).toHaveAttribute(ERROR, 'The show-password button has no accessible name. Add text, aria-label or aria-labelledby.');
    });

    it('reports an empty toggle-label', async () => {
      const host = await mount(page('toggle-label=" "'), 'artui-password');

      expect(host).toHaveAttribute(ERROR, 'The show-password button is named "" by its aria-label, which says nothing. Write a name that says what it is for.');
    });

    it('reports two buttons', async () => {
      const host = await mount(
        page('', `${INPUT}<button type="button" aria-label="Show password"></button><button type="button">Help</button>`),
        'artui-password',
      );

      expect(host).toHaveAttribute(ERROR, 'It holds one button, the show-password toggle. Put other buttons outside <artui-password>.');
    });

    it('logs the WCAG criterion of a missing name', async () => {
      await mount(page('', INPUT, ''), 'artui-password');

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-password> [WCAG 4.1.2]: The password input has no accessible name. Add a <label>, aria-label or aria-labelledby.',
      );
    });
  });

  describe('autocomplete in development', () => {
    it('accepts autocomplete="new-password"', async () => {
      await mount(page('', '<input id="pw" type="password" autocomplete="new-password">'), 'artui-password');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('accepts autocomplete="one-time-code"', async () => {
      await mount(page('', '<input id="pw" type="password" autocomplete="one-time-code">'), 'artui-password');

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('accepts a section and the webauthn token around the field name', async () => {
      await mount(
        page('', '<input id="pw" type="password" autocomplete="section-login current-password webauthn">'),
        'artui-password',
      );

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('warns about an input without autocomplete', async () => {
      await mount(page('', '<input id="pw" type="password">'), 'artui-password');

      expect(warnSpy).toHaveBeenCalledWith(
        '[artui] <artui-password> [WCAG 1.3.5]: The password input has no autocomplete. Add autocomplete="current-password" to a sign-in form, "new-password" to a sign-up or change form, or "one-time-code" to a code field, so password managers fill it.',
      );
    });

    it('warns about autocomplete="off"', async () => {
      await mount(page('', '<input id="pw" type="password" autocomplete="off">'), 'artui-password');

      expect(warnSpy).toHaveBeenCalledWith(
        '[artui] <artui-password> [WCAG 1.3.5]: The password input has autocomplete="off". Add autocomplete="current-password" to a sign-in form, "new-password" to a sign-up or change form, or "one-time-code" to a code field, so password managers fill it.',
      );
    });

    it('warns once, not on every update', async () => {
      await mount(page('', '<input id="pw" type="password">'), 'artui-password');

      await click(getToggle());

      expect(warnSpy).toHaveBeenCalledTimes(1);
    });

    it('does not paint the error overlay for a missing autocomplete', async () => {
      const host = await mount(page('', '<input id="pw" type="password">'), 'artui-password');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});
