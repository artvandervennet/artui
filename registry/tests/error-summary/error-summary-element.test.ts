import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/error-summary/error-summary-element';
import '../../components/field/field-element';
import '../../components/file-upload/file-upload-element';
import '../../components/number-field/number-field-element';
import '../../components/option-group/option-group-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';
const SUMMARY = '<artui-error-summary><h2>There is a problem</h2><ul></ul></artui-error-summary>';
const NAME = '<label for="name">Full name</label><input id="name" name="name" required>';
const EMAIL_FIELD = `<artui-field validation value-missing-message="Enter your email address">
  <label for="email">Email address</label>
  <input id="email" name="email" type="email" autocomplete="email" required>
</artui-field>`;
const PHONE_FIELD = `<artui-field validation value-missing-message="Enter a value">
  <label for="phone">Phone number</label>
  <input id="phone" name="phone" type="tel" autocomplete="tel" required>
</artui-field>`;
const QUANTITY_FIELD = `<artui-field>
  <label for="quantity">Quantity</label>
  <artui-number-field locale="en" min="1"><input id="quantity" name="quantity"></artui-number-field>
</artui-field>`;
const DOCUMENTS_FIELD = `<artui-field>
  <label for="documents">Documents</label>
  <artui-file-upload><input id="documents" name="documents" type="file" required></artui-file-upload>
</artui-field>`;
const CONTACT_GROUP = `<artui-option-group>
  <fieldset>
    <legend>How should we contact you?</legend>
    <label><input id="by-email" type="radio" name="contact" value="email" required> Email</label>
    <label><input id="by-phone" type="radio" name="contact" value="phone" required> Phone</label>
  </fieldset>
</artui-option-group>`;

function form(inner: string, attributes = ''): string {
  return `<form id="signup" ${attributes}>${SUMMARY}${inner}<button type="submit">Send</button></form>`;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-error-summary') as HTMLElement;
}

function getForm(): HTMLFormElement {
  return document.querySelector('form') as HTMLFormElement;
}

function getLinks(): HTMLAnchorElement[] {
  return [...getHost().querySelectorAll<HTMLAnchorElement>('li a')];
}

function getLinkTexts(): string[] {
  return getLinks().map((link) => link.textContent ?? '');
}

/** A submit as the browser makes it; the form's own submit is stopped so jsdom does not navigate. */
async function submit(formElement = getForm()): Promise<void> {
  formElement.addEventListener('submit', (event) => event.preventDefault(), { once: true });
  formElement.requestSubmit();
  await flush();
  await flush();
}

function type(id: string, value: string): void {
  const input = document.getElementById(id) as HTMLInputElement;
  input.value = value;
  input.dispatchEvent(new Event('input', { bubbles: true }));
}

describe('<artui-error-summary>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    Element.prototype.scrollIntoView = vi.fn();
    // jsdom draws nothing; every control counts as on screen.
    HTMLElement.prototype.checkVisibility = () => true;
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    Reflect.deleteProperty(Element.prototype, 'scrollIntoView');
    Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    document.body.innerHTML = '';
  });

  describe('collecting the errors of a failed submit', () => {
    it('lists nothing before a submit', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');

      expect(getLinks()).toHaveLength(0);
    });

    it('lists a field whose message names it as it is', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['Enter your email address']);
    });

    it('puts the name before a message that does not say which field it is about', async () => {
      await mount(form(PHONE_FIELD), 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['Phone number: Enter a value']);
    });

    it('puts the name before a message that holds it only inside another word', async () => {
      await mount(
        form(`<artui-field validation value-missing-message="Enter the page you are on">
          <label for="age">Age</label>
          <input id="age" name="age" inputmode="numeric" required>
        </artui-field>`),
        'artui-error-summary',
      );

      await submit();

      expect(getLinkTexts()).toEqual(['Age: Enter the page you are on']);
    });

    it('links each error to its control', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');

      await submit();

      expect(getLinks()[0]?.getAttribute('href')).toBe('#email');
    });

    it('lists a plain input that failed the browser check, with its validation message', async () => {
      await mount(form(NAME), 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['Full name: Constraints not satisfied']);
    });

    it('lists the errors in the order of the form', async () => {
      await mount(form(`${PHONE_FIELD}${NAME}${EMAIL_FIELD}`), 'artui-error-summary');

      await submit();

      expect(getLinks().map((link) => link.getAttribute('href'))).toEqual(['#phone', '#name', '#email']);
    });

    it('lists an option group once, named by its legend', async () => {
      await mount(form(CONTACT_GROUP), 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['How should we contact you?: Choose an option.']);
    });

    it('links an option group to its first option', async () => {
      await mount(form(CONTACT_GROUP), 'artui-error-summary');

      await submit();

      expect(getLinks()[0]?.getAttribute('href')).toBe('#by-email');
    });

    it('lists an error the app set on a field when it stopped the submit', async () => {
      await mount(
        form(`<artui-field><label for="user">Username</label><input id="user" name="user"></artui-field>`, 'novalidate'),
        'artui-error-summary',
      );
      getForm().addEventListener('submit', () => {
        document.querySelector('artui-field')?.setAttribute('error', 'That one is taken');
      });

      await submit();

      expect(getLinkTexts()).toEqual(['Username: That one is taken']);
    });

    it('lists the errors of a novalidate form that the fields stopped', async () => {
      await mount(form(EMAIL_FIELD, 'novalidate'), 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['Enter your email address']);
    });

    it('lists the message of a number field', async () => {
      await mount(form(QUANTITY_FIELD), 'artui-error-summary');
      type('quantity', '0');

      await submit();

      expect(getLinkTexts()).toEqual(['Quantity: Enter 1 or more.']);
    });

    it('lists the message of a file upload', async () => {
      await mount(form(DOCUMENTS_FIELD), 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['Documents: Select a file.']);
    });

    it('stops the browser bubble, which it replaces', async () => {
      await mount(form(NAME), 'artui-error-summary');
      const input = document.getElementById('name') as HTMLInputElement;
      let isPrevented = false;
      input.addEventListener('invalid', (event) => {
        isPrevented = event.defaultPrevented;
      });

      await submit();

      expect(isPrevented).toBe(true);
    });

    it('ignores the submit of another form', async () => {
      await mount(`${form(EMAIL_FIELD)}<form id="other">${NAME}</form>`, 'artui-error-summary');

      await submit(document.getElementById('other') as HTMLFormElement);

      expect(getLinks()).toHaveLength(0);
    });

    it('reads the form named by for', async () => {
      await mount(
        `${SUMMARY.replace('<artui-error-summary>', '<artui-error-summary for="signup">')}<form id="signup">${EMAIL_FIELD}</form>`,
        'artui-error-summary',
      );

      await submit();

      expect(getLinkTexts()).toEqual(['Enter your email address']);
    });
  });

  describe('focus', () => {
    it('takes focus after a failed submit', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');

      await submit();

      expect(document.activeElement).toBe(getHost());
    });

    // In the same task, so the first invalid field the fields focus is never drawn focused.
    it('takes focus before the failed submit returns', async () => {
      await mount(form(`${NAME}${EMAIL_FIELD}`), 'artui-error-summary');

      getForm().requestSubmit();

      expect(document.activeElement).toBe(getHost());
    });

    it('takes focus before the submit of a novalidate form returns', async () => {
      await mount(form(EMAIL_FIELD, 'novalidate'), 'artui-error-summary');

      getForm().requestSubmit();

      expect(document.activeElement).toBe(getHost());
    });

    it('can take focus while it is focused', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');

      await submit();

      expect(getHost().getAttribute('tabindex')).toBe('-1');
    });

    it('leaves the tab order when focus leaves it', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      await submit();

      (document.getElementById('email') as HTMLInputElement).focus();

      expect(getHost().hasAttribute('tabindex')).toBe(false);
    });

    it('stays where it is on a submit without errors', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      type('email', 'ada@example.com');

      await submit();

      expect(document.activeElement).toBe(document.body);
    });
  });

  describe('updates', () => {
    it('keeps the list while the user fixes a field', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      await submit();

      type('email', 'ada@example.com');
      await flush();

      expect(getLinks()).toHaveLength(1);
    });

    it('leaves the items in place on a second submit with the same errors', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      await submit();
      const [link] = getLinks();

      await submit();

      expect(getLinks()[0]).toBe(link);
    });

    it('empties the list on the next submit without errors', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      await submit();
      type('email', 'ada@example.com');

      await submit();

      expect(getLinks()).toHaveLength(0);
    });

    it('empties the list when the form is reset', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      await submit();

      getForm().reset();
      await flush();

      expect(getLinks()).toHaveLength(0);
    });
  });

  describe('links', () => {
    it('moves focus to the control of a link', async () => {
      await mount(form(`${EMAIL_FIELD}${NAME}`), 'artui-error-summary');
      await submit();

      getLinks()[1]?.click();

      expect(document.activeElement).toBe(document.getElementById('name'));
    });

    it('moves focus to the first option of a group', async () => {
      await mount(form(CONTACT_GROUP), 'artui-error-summary');
      await submit();

      getLinks()[0]?.click();

      expect(document.activeElement).toBe(document.getElementById('by-email'));
    });

    it('shows the label of the control, not only the control', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');
      await submit();

      getLinks()[0]?.click();

      expect(vi.mocked(Element.prototype.scrollIntoView).mock.contexts.at(-1)).toBe(document.querySelector('label[for="email"]'));
    });

    it('focuses the control a composite element draws when its native one is not shown', async () => {
      await mount(
        `<form>
          <artui-error-summary><h2>There is a problem</h2><ul><li><a href="#countries">Choose a country</a></li></ul></artui-error-summary>
          <div id="composite"><select id="countries" multiple aria-label="Countries"></select></div>
        </form>`,
        'artui-error-summary',
      );
      const shadow = (document.getElementById('composite') as HTMLElement).attachShadow({ mode: 'open' });
      shadow.innerHTML = '<button type="button">Countries</button>';
      HTMLElement.prototype.checkVisibility = function (this: HTMLElement) {
        return this.localName !== 'select';
      };

      getLinks()[0]?.click();

      expect(shadow.activeElement).toBe(shadow.querySelector('button'));
    });

    it('focuses the first control inside an authored target that is not one', async () => {
      await mount(
        `<form id="signup">
          <artui-error-summary><h2>There is a problem</h2><ul><li><a href="#contact">Choose how we contact you</a></li></ul></artui-error-summary>
          <fieldset id="contact"><legend>Contact</legend><label><input id="c1" type="radio" name="c"> Email</label></fieldset>
        </form>`,
        'artui-error-summary',
      );

      getLinks()[0]?.click();

      expect(document.activeElement).toBe(document.getElementById('c1'));
    });
  });

  describe('errors in the markup (server-rendered)', () => {
    const AUTHORED = `<form id="signup">
      <artui-error-summary><h2>There is a problem</h2><ul><li><a href="#email">Enter your email address</a></li></ul></artui-error-summary>
      ${EMAIL_FIELD}${NAME}<button type="submit">Send</button>
    </form>`;

    it('takes focus when the page loads with errors', async () => {
      await mount(AUTHORED, 'artui-error-summary');

      expect(document.activeElement).toBe(getHost());
    });

    it('accepts a link to the id a field has yet to give its control', async () => {
      await mount(
        `<form id="signup">
          <artui-error-summary><h2>There is a problem</h2><ul><li><a href="#email">Enter your email address</a></li></ul></artui-error-summary>
          <artui-field><label for="email">Email address</label><input name="email" type="email" autocomplete="email"></artui-field>
        </form>`,
        'artui-error-summary',
      );

      expect(getHost().hasAttribute(ERROR)).toBe(false);
    });

    it('takes focus when errors are written into an empty list', async () => {
      await mount(form(EMAIL_FIELD), 'artui-error-summary');

      getHost().querySelector('ul')?.insertAdjacentHTML('beforeend', '<li><a href="#email">Enter your email address</a></li>');
      await flush();

      expect(document.activeElement).toBe(getHost());
    });

    it('takes focus again when the server sends other errors', async () => {
      await mount(AUTHORED, 'artui-error-summary');
      (document.getElementById('name') as HTMLInputElement).focus();

      const link = getHost().querySelector('li a') as HTMLAnchorElement;
      link.textContent = 'Enter an email address in the correct format';
      await flush();

      expect(document.activeElement).toBe(getHost());
    });

    it('leaves focus in a field when the app drops the error the user fixed', async () => {
      await mount(
        `<form id="signup">
          <artui-error-summary><h2>There is a problem</h2><ul>
            <li><a href="#email">Enter your email address</a></li>
            <li><a href="#name">Enter your full name</a></li>
          </ul></artui-error-summary>
          ${EMAIL_FIELD}${NAME}
        </form>`,
        'artui-error-summary',
      );
      const name = document.getElementById('name') as HTMLInputElement;
      name.focus();

      getHost().querySelector('li:last-child')?.remove();
      await flush();

      expect(document.activeElement).toBe(name);
    });

    it('keeps the written errors on a failed submit and adds the others', async () => {
      await mount(AUTHORED, 'artui-error-summary');

      await submit();

      expect(getLinkTexts()).toEqual(['Enter your email address', 'Full name: Constraints not satisfied']);
    });
  });

  describe('development checks', () => {
    it('accepts a heading and a list in a form', async () => {
      const host = await mount(form(EMAIL_FIELD), 'artui-error-summary');

      expect(host.hasAttribute(ERROR)).toBe(false);
    });

    it('reports a summary without a heading first', async () => {
      const host = await mount(
        `<form><artui-error-summary><p>There is a problem</p><ul></ul></artui-error-summary>${NAME}</form>`,
        'artui-error-summary',
      );

      expect(host.getAttribute(ERROR)).toMatch(/Start <artui-error-summary> with a heading/);
    });

    it('reports an empty heading', async () => {
      const host = await mount(`<form><artui-error-summary><h2> </h2><ul></ul></artui-error-summary>${NAME}</form>`, 'artui-error-summary');

      expect(host.getAttribute(ERROR)).toMatch(/heading says nothing/);
    });

    it('reports a summary without a list', async () => {
      const host = await mount(`<form><artui-error-summary><h2>There is a problem</h2></artui-error-summary>${NAME}</form>`, 'artui-error-summary');

      expect(host.getAttribute(ERROR)).toMatch(/Put a <ul> after the heading/);
    });

    it('reports a summary outside a form without for', async () => {
      const host = await mount(SUMMARY, 'artui-error-summary');

      expect(host.getAttribute(ERROR)).toMatch(/finds no form/);
    });

    it('reports a for that names no form', async () => {
      const host = await mount(
        `${SUMMARY.replace('<artui-error-summary>', '<artui-error-summary for="nope">')}<form id="signup">${NAME}</form>`,
        'artui-error-summary',
      );

      expect(host.getAttribute(ERROR)).toMatch(/for="nope"/);
    });

    it('reports a link to an id that does not exist', async () => {
      const host = await mount(
        `<form><artui-error-summary><h2>There is a problem</h2><ul><li><a href="#mail">Enter your email address</a></li></ul></artui-error-summary>${NAME}</form>`,
        'artui-error-summary',
      );

      expect(host.getAttribute(ERROR)).toMatch(/#mail/);
    });

    it('reports an item that is not a link to a field', async () => {
      const host = await mount(
        `<form><artui-error-summary><h2>There is a problem</h2><ul><li>Enter your name</li></ul></artui-error-summary>${NAME}</form>`,
        'artui-error-summary',
      );

      expect(host.getAttribute(ERROR)).toMatch(/link to the field/);
    });

    it('warns when the summary comes after the fields', async () => {
      await mount(`<form>${NAME}${SUMMARY}</form>`, 'artui-error-summary');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringMatching(/before the fields/));
    });
  });
});
