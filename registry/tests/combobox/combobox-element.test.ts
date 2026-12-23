import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/combobox/combobox-element';
import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';

import type { ArtuiComboboxElement, ValueChangeDetail } from '../../components/combobox/combobox-element';

const ERROR = 'data-artui-error';
const LABEL = '<label for="city">City</label>';
const INPUT = '<input id="city" name="city">';
const OPTIONS =
  '<div role="option" id="o-bru" data-value="bru">Brussels</div>' +
  '<div role="option" id="o-ant" data-value="ant">Antwerp</div>' +
  '<div role="option" id="o-gen" data-value="gen" aria-disabled="true">Ghent</div>' +
  '<div role="option" id="o-lie" data-value="lie">Liège</div>' +
  '<div role="option" id="o-bra" data-value="bra">Bruges</div>' +
  '<div role="option" id="o-leu" data-value="leu">Leuven</div>';
const LISTBOX = `<div role="listbox" id="cities" aria-label="Cities" popover="manual">${OPTIONS}</div>`;

function page(host = 'filter', inner = `${INPUT}${LISTBOX}`, before = LABEL): string {
  return `<form id="form">${before}<artui-combobox ${host}>${inner}</artui-combobox><button type="button" id="after">After</button></form>`;
}

function getInput(): HTMLInputElement {
  return document.getElementById('city') as HTMLInputElement;
}

function getListbox(): HTMLElement {
  return document.querySelector('artui-combobox > [role="listbox"]') as HTMLElement;
}

function getOption(id: string): HTMLElement {
  return document.getElementById(id) as HTMLElement;
}

function getLiveRegion(host: Element): Element {
  return host.shadowRoot?.querySelector('[role="status"]') as Element;
}

function visibleOptionIds(): string[] {
  return Array.from(getListbox().querySelectorAll<HTMLElement>('[role="option"]'))
    .filter((option) => !option.hidden)
    .map((option) => option.id);
}

async function typeText(text: string): Promise<void> {
  const input = getInput();
  input.focus();
  input.value = text;
  input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText', data: text }));
  await flush();
}

function keyDown(key: string, init: KeyboardEventInit = {}): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
  getInput().dispatchEvent(event);
  return event;
}

async function press(key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const event = keyDown(key, init);
  await flush();
  return event;
}

// jsdom builds form data without the formdata event browsers fire, so this
// fires it the way a submission does.
function submittedData(): FormData {
  const form = document.getElementById('form') as HTMLFormElement;
  const formData = new FormData(form);
  form.dispatchEvent(Object.assign(new Event('formdata', { bubbles: true }), { formData }));
  return formData;
}

function listen<T>(host: Element, type: string): T[] {
  const details: T[] = [];
  host.addEventListener(type, (event) => details.push((event as CustomEvent<T>).detail));
  return details;
}

describe('<artui-combobox>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('roles and states', () => {
    it('gives the input the combobox role', async () => {
      await mount(page(), 'artui-combobox');

      expect(getInput()).toHaveRole('combobox');
    });

    it('says the input autocompletes with a list', async () => {
      await mount(page(), 'artui-combobox');

      expect(getInput()).toHaveAttribute('aria-autocomplete', 'list');
    });

    it('points aria-controls at the listbox', async () => {
      await mount(page(), 'artui-combobox');

      expect(getInput()).toHaveAttribute('aria-controls', 'cities');
    });

    it('gives a listbox without an id one, for aria-controls', async () => {
      await mount(page('filter', `${INPUT}<div role="listbox" aria-label="Cities">${OPTIONS}</div>`), 'artui-combobox');

      expect(getInput().getAttribute('aria-controls')).toBe(getListbox().id);
    });

    it('starts collapsed', async () => {
      await mount(page(), 'artui-combobox');

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('makes the listbox a manual popover', async () => {
      await mount(page('filter', `${INPUT}<div role="listbox" aria-label="Cities">${OPTIONS}</div>`), 'artui-combobox');

      expect(getListbox()).toHaveAttribute('popover', 'manual');
    });

    it('marks every option as not selected at rest', async () => {
      await mount(page(), 'artui-combobox');

      expect(getOption('o-bru')).toHaveAttribute('aria-selected', 'false');
    });

    it('keeps the input named by its label', async () => {
      await mount(page(), 'artui-combobox');

      expect(getInput()).toHaveAccessibleName('City');
    });
  });

  describe('typing', () => {
    it('opens the list', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('br');

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });

    it('sets the open attribute on the host', async () => {
      const host = await mount(page(), 'artui-combobox');

      await typeText('br');

      expect(host).toHaveAttribute('open');
    });

    it('fires artui-open-change', async () => {
      const host = await mount(page(), 'artui-combobox');
      const changes = listen<{ open: boolean }>(host, 'artui-open-change');

      await typeText('br');

      expect(changes).toEqual([{ open: true }]);
    });

    it('fires artui-query-change with the text', async () => {
      const host = await mount(page(), 'artui-combobox');
      const queries = listen<{ query: string }>(host, 'artui-query-change');

      await typeText('br');

      expect(queries).toEqual([{ query: 'br' }]);
    });

    it('hides the options that do not contain the text when filtering', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('br');

      expect(visibleOptionIds()).toEqual(['o-bru', 'o-bra']);
    });

    it('matches regardless of case', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('ANTW');

      expect(visibleOptionIds()).toEqual(['o-ant']);
    });

    it('matches regardless of accents', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('liege');

      expect(visibleOptionIds()).toEqual(['o-lie']);
    });

    it('matches inside the text, not only at the start', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('uve');

      expect(visibleOptionIds()).toEqual(['o-leu']);
    });

    it('hides no option without the filter attribute', async () => {
      await mount(page(''), 'artui-combobox');

      await typeText('br');

      expect(visibleOptionIds()).toHaveLength(6);
    });

    it('shows every option again when the text is erased', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      await typeText('');

      expect(visibleOptionIds()).toHaveLength(6);
    });

    it('hides a group without matching options', async () => {
      await mount(
        page(
          'filter',
          `${INPUT}<div role="listbox" aria-label="Cities"><div role="group" id="north" aria-label="North"><div role="option">Antwerp</div></div><div role="group" aria-label="Centre"><div role="option">Brussels</div></div></div>`,
        ),
        'artui-combobox',
      );

      await typeText('bru');

      expect(getOption('north')).toHaveAttribute('hidden');
    });

    it('shows the no-results message in the list when nothing matches', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('xyz');

      expect(getListbox()).toHaveAttribute('data-message', 'No results.');
    });

    it('stays collapsed for a readonly input', async () => {
      await mount(page('filter', `<input id="city" readonly>${LISTBOX}`), 'artui-combobox');

      await typeText('br');

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('marks the host empty while the input has no text', async () => {
      const host = await mount(page(), 'artui-combobox');

      expect(host).toHaveAttribute('data-empty');
    });

    it('drops the empty mark once there is text', async () => {
      const host = await mount(page(), 'artui-combobox');

      await typeText('b');

      expect(host).not.toHaveAttribute('data-empty');
    });
  });

  describe('arrow keys', () => {
    it('Down opens a closed list on its first option', async () => {
      await mount(page(), 'artui-combobox');

      await press('ArrowDown');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-bru');
    });

    it('Up opens a closed list on its last option', async () => {
      await mount(page(), 'artui-combobox');

      await press('ArrowUp');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-leu');
    });

    it('Alt+Down opens the list without an active option', async () => {
      await mount(page(), 'artui-combobox');

      await press('ArrowDown', { altKey: true });

      expect(getInput()).not.toHaveAttribute('aria-activedescendant');
    });

    it('Alt+Down opens the list', async () => {
      await mount(page(), 'artui-combobox');

      await press('ArrowDown', { altKey: true });

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });

    it('Down moves to the next option', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('ArrowDown');

      expect(getOption('o-ant')).toHaveAttribute('aria-selected', 'true');
    });

    it('Down skips a disabled option', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');
      await press('ArrowDown');

      await press('ArrowDown');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-lie');
    });

    it('Down on the last option wraps to the first', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowUp');

      await press('ArrowDown');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-bru');
    });

    it('Up on the first option wraps to the last', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('ArrowUp');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-leu');
    });

    it('moves only through the options that match', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');
      await press('ArrowDown');

      await press('ArrowDown');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-bra');
    });

    it('keeps the text while moving', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      await press('ArrowDown');

      expect(getInput()).toHaveValue('br');
    });

    it('stops the arrow from moving the caret', async () => {
      await mount(page(), 'artui-combobox');

      const event = await press('ArrowDown');

      expect(event.defaultPrevented).toBe(true);
    });

    it('Alt+Up closes the list', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('ArrowUp', { altKey: true });

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('Home sends the caret to the text, leaving no active option', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('Home');

      expect(getInput()).not.toHaveAttribute('aria-activedescendant');
    });

    it('Home leaves the caret move to the browser', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      const event = await press('Home');

      expect(event.defaultPrevented).toBe(false);
    });

    it('typing after moving leaves no active option', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await typeText('a');

      expect(getInput()).not.toHaveAttribute('aria-activedescendant');
    });

    it('opens a list with an accepted option on that option', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');
      await press('ArrowDown');
      await press('Enter');

      await press('ArrowDown');

      expect(getInput()).toHaveAttribute('aria-activedescendant', 'o-ant');
    });

    it('shows every option again after one is accepted', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('bru');
      await press('ArrowDown');
      await press('Enter');

      await press('ArrowDown');

      expect(visibleOptionIds()).toHaveLength(6);
    });
  });

  describe('Enter', () => {
    it('accepts the active option into the input', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('Enter');

      expect(getInput()).toHaveValue('Brussels');
    });

    it('closes the list after accepting', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('Enter');

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('stops the form from submitting when it accepts', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      const event = await press('Enter');

      expect(event.defaultPrevented).toBe(true);
    });

    it('fires artui-value-change with the option value and text', async () => {
      const host = await mount(page(), 'artui-combobox');
      const values = listen<ValueChangeDetail>(host, 'artui-value-change');
      await press('ArrowDown');

      await press('Enter');

      expect(values).toEqual([{ value: 'bru', label: 'Brussels' }]);
    });

    it('fires change on the input, as a native suggestion does', async () => {
      await mount(page(), 'artui-combobox');
      const onChange = vi.fn();
      getInput().addEventListener('change', onChange);
      await press('ArrowDown');

      await press('Enter');

      expect(onChange).toHaveBeenCalledOnce();
    });

    it('fires artui-query-change with the accepted text', async () => {
      const host = await mount(page(), 'artui-combobox');
      const queries = listen<{ query: string }>(host, 'artui-query-change');
      await press('ArrowDown');

      await press('Enter');

      expect(queries).toEqual([{ query: 'Brussels' }]);
    });

    it('exposes the value on the host', async () => {
      const host = await mount<ArtuiComboboxElement>(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('Enter');

      expect(host.value).toBe('bru');
    });

    it('writes data-label to the input, not the whole option text', async () => {
      await mount(
        page(
          'filter',
          `${INPUT}<div role="listbox" aria-label="People"><div role="option" id="jane" data-value="u1" data-label="Jane Doe"><img src="" alt=""><span>Jane Doe</span><span>jane@example.com</span></div></div>`,
        ),
        'artui-combobox',
      );
      await press('ArrowDown');

      await press('Enter');

      expect(getInput()).toHaveValue('Jane Doe');
    });

    it('lets the form submit when the list is closed', async () => {
      await mount(page(), 'artui-combobox');

      const event = await press('Enter');

      expect(event.defaultPrevented).toBe(false);
    });

    it('closes an open list without an active option and keeps the form from submitting', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      const event = await press('Enter');

      expect(event.defaultPrevented).toBe(true);
    });

    it('commits typed text that names an option as that option', async () => {
      const host = await mount<ArtuiComboboxElement>(page(), 'artui-combobox');
      await typeText('antwerp');

      await press('Enter');

      expect(host.value).toBe('ant');
    });

    it('writes the option text over typed text that names it in other case', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('antwerp');

      await press('Enter');

      expect(getInput()).toHaveValue('Antwerp');
    });
  });

  describe('Escape', () => {
    it('closes the list', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      await press('Escape');

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps the text when it closes the list', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      await press('Escape');

      expect(getInput()).toHaveValue('br');
    });

    it('stops a dialog around it from closing while the list is open', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      const event = await press('Escape');

      expect(event.defaultPrevented).toBe(true);
    });

    it('clears the text when the list is closed', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');
      await press('Escape');

      await press('Escape');

      expect(getInput()).toHaveValue('');
    });

    it('fires artui-query-change when it clears', async () => {
      const host = await mount(page(), 'artui-combobox');
      await typeText('br');
      await press('Escape');
      const queries = listen<{ query: string }>(host, 'artui-query-change');

      await press('Escape');

      expect(queries).toEqual([{ query: '' }]);
    });

    it('lets Escape through in an empty, closed field', async () => {
      await mount(page(), 'artui-combobox');

      const event = await press('Escape');

      expect(event.defaultPrevented).toBe(false);
    });
  });

  describe('Tab and focus', () => {
    it('Tab closes the list without accepting the active option', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');
      await press('ArrowDown');

      await userEvent.tab();
      await flush();

      expect(getInput()).toHaveValue('br');
    });

    it('closes the list when focus moves out of the host', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      document.getElementById('after')?.focus();
      await flush();

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });
  });

  describe('pointer', () => {
    it('accepts a clicked option', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      getOption('o-bra').click();
      await flush();

      expect(getInput()).toHaveValue('Bruges');
    });

    it('accepts a click on the picture or text inside an option', async () => {
      await mount(
        page(
          'filter',
          `${INPUT}<div role="listbox" aria-label="People"><div role="option" data-value="u1" data-label="Jane Doe"><span id="inner">Jane Doe</span></div></div>`,
        ),
        'artui-combobox',
      );
      await press('ArrowDown', { altKey: true });

      getOption('inner').click();
      await flush();

      expect(getInput()).toHaveValue('Jane Doe');
    });

    it('ignores a click on a disabled option', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown', { altKey: true });

      getOption('o-gen').click();
      await flush();

      expect(getInput()).toHaveValue('');
    });

    it('keeps focus in the input on a mouse press on an option', async () => {
      await mount(page(), 'artui-combobox');
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });

      getOption('o-bru').dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('opens the list when the input is clicked', async () => {
      await mount(page(), 'artui-combobox');

      getInput().click();
      await flush();

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes the list on a press outside', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      await flush();

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('stays open on a press inside', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      getOption('o-bru').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }));
      await flush();

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });
  });

  describe('clear button', () => {
    const WITH_CLEAR = `${INPUT}<button aria-label="Clear">×</button>${LISTBOX}`;

    it('keeps the clear button out of the tab order', async () => {
      await mount(page('filter', WITH_CLEAR), 'artui-combobox');

      expect(document.querySelector('artui-combobox > button')).toHaveAttribute('tabindex', '-1');
    });

    it('makes the clear button a plain button', async () => {
      await mount(page('filter', WITH_CLEAR), 'artui-combobox');

      expect(document.querySelector('artui-combobox > button')).toHaveAttribute('type', 'button');
    });

    it('clears the text', async () => {
      await mount(page('filter', WITH_CLEAR), 'artui-combobox');
      await typeText('br');

      (document.querySelector('artui-combobox > button') as HTMLButtonElement).click();
      await flush();

      expect(getInput()).toHaveValue('');
    });

    it('clears the value', async () => {
      const host = await mount(page('filter', WITH_CLEAR), 'artui-combobox');
      await press('ArrowDown');
      await press('Enter');
      const values = listen<ValueChangeDetail>(host, 'artui-value-change');

      (document.querySelector('artui-combobox > button') as HTMLButtonElement).click();
      await flush();

      expect(values).toEqual([{ value: '', label: '' }]);
    });

    it('puts focus back in the input', async () => {
      await mount(page('filter', WITH_CLEAR), 'artui-combobox');
      await typeText('br');

      (document.querySelector('artui-combobox > button') as HTMLButtonElement).click();
      await flush();

      expect(getInput()).toHaveFocus();
    });

    it('is disabled with the input', async () => {
      await mount(page('filter', `<input id="city" disabled><button aria-label="Clear">×</button>${LISTBOX}`), 'artui-combobox');

      expect(document.querySelector('artui-combobox > button')).toHaveAttribute('disabled');
    });
  });

  describe('input method composition', () => {
    async function compose(text: string): Promise<void> {
      const input = getInput();
      input.focus();
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
      input.value = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, inputType: 'insertCompositionText' }));
      await flush();
    }

    it('does not fire artui-query-change mid-composition', async () => {
      const host = await mount(page(), 'artui-combobox');
      const queries = listen<{ query: string }>(host, 'artui-query-change');

      await compose('ぶ');

      expect(queries).toEqual([]);
    });

    it('does not filter mid-composition', async () => {
      await mount(page(), 'artui-combobox');

      await compose('ぶ');

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('ignores Enter that ends a composition', async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');

      await press('Enter', { isComposing: true });

      expect(getInput()).toHaveValue('');
    });

    it('ignores Escape during composition (keyCode 229 in Safari)', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('br');

      await press('Escape', { keyCode: 229 } as KeyboardEventInit);

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });

    it('fires artui-query-change once the composition ends', async () => {
      const host = await mount(page(), 'artui-combobox');
      const queries = listen<{ query: string }>(host, 'artui-query-change');
      await compose('ぶ');

      getInput().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'ぶ' }));
      await flush();

      expect(queries).toEqual([{ query: 'ぶ' }]);
    });

    it('hears the text once when an input event follows compositionend', async () => {
      const host = await mount(page(), 'artui-combobox');
      const queries = listen<{ query: string }>(host, 'artui-query-change');
      await compose('ぶ');

      getInput().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: 'ぶ' }));
      getInput().dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
      await flush();

      expect(queries).toHaveLength(1);
    });
  });

  describe('async options', () => {
    it('marks the listbox busy while loading', async () => {
      await mount(page('loading'), 'artui-combobox');

      expect(getListbox()).toHaveAttribute('aria-busy', 'true');
    });

    it('shows the loading message while loading without options', async () => {
      await mount(page('loading', `${INPUT}<div role="listbox" aria-label="People"></div>`), 'artui-combobox');
      await typeText('ja');

      expect(getListbox()).toHaveAttribute('data-message', 'Loading…');
    });

    it('shows loading-message', async () => {
      await mount(page('loading loading-message="Laden…"', `${INPUT}<div role="listbox" aria-label="People"></div>`), 'artui-combobox');
      await typeText('ja');

      expect(getListbox()).toHaveAttribute('data-message', 'Laden…');
    });

    it('opens on options that arrive after typing', async () => {
      await mount(page('', `${INPUT}<div role="listbox" aria-label="People"></div>`), 'artui-combobox');
      await typeText('');

      getListbox().innerHTML = '<div role="option">Jane</div>';
      await flush();

      expect(getInput()).toHaveAttribute('aria-expanded', 'true');
    });

    it('stays collapsed with an empty query and no options', async () => {
      await mount(page('', `${INPUT}<div role="listbox" aria-label="People"></div>`), 'artui-combobox');

      await typeText('');

      expect(getInput()).toHaveAttribute('aria-expanded', 'false');
    });

    it('drops an active option the new results no longer hold', async () => {
      await mount(page(''), 'artui-combobox');
      await press('ArrowDown');

      getListbox().innerHTML = '<div role="option" id="jane">Jane</div>';
      await flush();

      expect(getInput()).not.toHaveAttribute('aria-activedescendant');
    });
  });

  describe('announcements', () => {
    async function settle(): Promise<void> {
      vi.advanceTimersByTime(500);
      await Promise.resolve();
      await Promise.resolve();
    }

    async function typeAndSettle(text: string): Promise<void> {
      const input = getInput();
      input.value = text;
      input.dispatchEvent(new InputEvent('input', { bubbles: true, inputType: 'insertText' }));
      await Promise.resolve();
      await settle();
    }

    it('announces how many options match', async () => {
      const host = await mount(page(), 'artui-combobox');
      vi.useFakeTimers();

      await typeAndSettle('b');

      expect(getLiveRegion(host)).toHaveTextContent('2 results available.');
    });

    it('announces a single match', async () => {
      const host = await mount(page(), 'artui-combobox');
      vi.useFakeTimers();

      await typeAndSettle('antw');

      expect(getLiveRegion(host)).toHaveTextContent('1 result available.');
    });

    it('announces no results', async () => {
      const host = await mount(page(), 'artui-combobox');
      vi.useFakeTimers();

      await typeAndSettle('xyz');

      expect(getLiveRegion(host)).toHaveTextContent('No results.');
    });

    it('announces results-message', async () => {
      const host = await mount(page('filter results-message="{count} steden gevonden."'), 'artui-combobox');
      vi.useFakeTimers();

      await typeAndSettle('b');

      expect(getLiveRegion(host)).toHaveTextContent('2 steden gevonden.');
    });

    it('waits until typing pauses', async () => {
      const host = await mount(page(), 'artui-combobox');
      vi.useFakeTimers();
      getInput().value = 'b';
      getInput().dispatchEvent(new InputEvent('input', { bubbles: true }));
      await Promise.resolve();

      vi.advanceTimersByTime(300);
      await Promise.resolve();

      expect(getLiveRegion(host)).toHaveTextContent('');
    });

    it('says nothing while loading', async () => {
      const host = await mount(page('loading', `${INPUT}<div role="listbox" aria-label="People"></div>`), 'artui-combobox');
      vi.useFakeTimers();

      await typeAndSettle('ja');

      expect(getLiveRegion(host)).toHaveTextContent('');
    });

    it('announces the results when loading ends', async () => {
      const host = await mount(page('loading', `${INPUT}<div role="listbox" aria-label="People"></div>`), 'artui-combobox');
      vi.useFakeTimers();
      await typeAndSettle('ja');

      host.removeAttribute('loading');
      getListbox().innerHTML = '<div role="option">Jane</div><div role="option">James</div>';
      await vi.advanceTimersByTimeAsync(0);
      await settle();

      expect(getLiveRegion(host)).toHaveTextContent('2 results available.');
    });
  });

  describe('free text and strict mode', () => {
    it('commits any text in free-text mode', async () => {
      const host = await mount(page('filter free-text'), 'artui-combobox');
      const values = listen<ValueChangeDetail>(host, 'artui-value-change');
      await typeText('Namur');

      await press('Enter');

      expect(values).toEqual([{ value: 'Namur', label: 'Namur' }]);
    });

    it('marks text that names no option invalid once committed', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('Namur');

      await press('Enter');

      expect(getInput()).toHaveAttribute('aria-invalid', 'true');
    });

    it('does not mark the text invalid while typing', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('Namur');

      expect(getInput()).not.toHaveAttribute('aria-invalid');
    });

    it('keeps the form from submitting text that names no option', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('Namur');

      expect(getInput().validationMessage).toBe('Choose one of the suggestions.');
    });

    it('says invalid-message', async () => {
      await mount(page('filter invalid-message="Kies een stad uit de lijst."'), 'artui-combobox');

      await typeText('Namur');

      expect(getInput().validationMessage).toBe('Kies een stad uit de lijst.');
    });

    it('accepts text that names an option', async () => {
      await mount(page(), 'artui-combobox');

      await typeText('Leuven');

      expect(getInput().validity.valid).toBe(true);
    });

    it('drops the invalid mark once the text is fixed', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('Namur');
      await press('Enter');

      await typeText('Leuven');

      expect(getInput()).not.toHaveAttribute('aria-invalid');
    });

    it('keeps the text the user typed', async () => {
      await mount(page(), 'artui-combobox');
      await typeText('Namur');

      await press('Enter');

      expect(getInput()).toHaveValue('Namur');
    });
  });

  describe('form value', () => {
    it("submits the option's value under the input's name", async () => {
      await mount(page(), 'artui-combobox');
      await press('ArrowDown');
      await press('Enter');

      const data = submittedData();

      expect(data.get('city')).toBe('bru');
    });

    it('submits the typed text in free-text mode', async () => {
      await mount(page('filter free-text'), 'artui-combobox');
      await typeText('Namur');

      const data = submittedData();

      expect(data.get('city')).toBe('Namur');
    });

    it('submits the text once it is edited after accepting', async () => {
      await mount(page('filter free-text'), 'artui-combobox');
      await press('ArrowDown');
      await press('Enter');
      await typeText('Brussels North');

      const data = submittedData();

      expect(data.get('city')).toBe('Brussels North');
    });
  });

  describe('value attribute', () => {
    it('writes the label of the option it names into an empty input', async () => {
      await mount(page('filter value="ant"'), 'artui-combobox');

      expect(getInput()).toHaveValue('Antwerp');
    });

    it('takes the value from it', async () => {
      const host = await mount<ArtuiComboboxElement>(page('filter value="ant"'), 'artui-combobox');

      expect(host.value).toBe('ant');
    });

    it('leaves the text the server rendered', async () => {
      await mount(page('filter value="ant"', `<input id="city" value="Antwerpen">${LISTBOX}`), 'artui-combobox');

      expect(getInput()).toHaveValue('Antwerpen');
    });

    it('writes the new label when it changes', async () => {
      const host = await mount(page('filter value="ant"'), 'artui-combobox');

      host.setAttribute('value', 'leu');
      await flush();

      expect(getInput()).toHaveValue('Leuven');
    });

    it('clears the input when it becomes empty', async () => {
      const host = await mount(page('filter value="ant"'), 'artui-combobox');

      host.setAttribute('value', '');
      await flush();

      expect(getInput()).toHaveValue('');
    });

    it('does not fire artui-value-change for a value set from outside', async () => {
      const host = await mount(page('filter value="ant"'), 'artui-combobox');
      const values = listen<ValueChangeDetail>(host, 'artui-value-change');

      host.setAttribute('value', 'leu');
      await flush();

      expect(values).toEqual([]);
    });
  });

  describe('datalist', () => {
    const DATALIST =
      '<input id="city" name="city" list="city-list"><datalist id="city-list"><option value="Brussels"></option><option value="bxl-n">Brussels North</option><option value="Antwerp"></option></datalist>';

    it('draws the datalist options as a listbox', async () => {
      await mount(page('', DATALIST), 'artui-combobox');

      expect(Array.from(getListbox().querySelectorAll('[role="option"]'), (option) => option.textContent)).toEqual([
        'Brussels',
        'Brussels North',
        'Antwerp',
      ]);
    });

    it('names the drawn listbox after the input', async () => {
      await mount(page('', DATALIST), 'artui-combobox');

      expect(getListbox()).toHaveAttribute('aria-label', 'City');
    });

    it('drops the list attribute, so the native popup stays away', async () => {
      await mount(page('', DATALIST), 'artui-combobox');

      expect(getInput()).not.toHaveAttribute('list');
    });

    it('puts the list attribute back when the element leaves the page', async () => {
      const host = await mount(page('', DATALIST), 'artui-combobox');
      const input = getInput();

      host.remove();

      expect(input).toHaveAttribute('list', 'city-list');
    });

    it('filters the datalist options', async () => {
      await mount(page('', DATALIST), 'artui-combobox');

      await typeText('north');

      expect(Array.from(getListbox().querySelectorAll<HTMLElement>('[role="option"]:not([hidden])'), (option) => option.textContent)).toEqual([
        'Brussels North',
      ]);
    });

    it('submits the datalist option value', async () => {
      await mount(page('', DATALIST), 'artui-combobox');
      await typeText('north');
      await press('ArrowDown');
      await press('Enter');

      const data = submittedData();

      expect(data.get('city')).toBe('bxl-n');
    });
  });

  describe('development checks', () => {
    it('reports nothing for correct markup', async () => {
      const host = await mount(page(), 'artui-combobox');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a missing input', async () => {
      const host = await mount(page('filter', LISTBOX), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toContain('needs an <input>');
    });

    it('reports a second input', async () => {
      const host = await mount(page('filter', `${INPUT}<input aria-label="Other">${LISTBOX}`), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toContain('wraps one input');
    });

    it('reports an input that does not edit text', async () => {
      const host = await mount(page('filter', `<input id="city" type="number">${LISTBOX}`), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toContain('type="number"');
    });

    it('reports an input without a name', async () => {
      const host = await mount(page('filter', `${INPUT}${LISTBOX}`, ''), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toBe('The input has no accessible name. Add a <label>, aria-label or aria-labelledby.');
    });

    it('logs the problem with its WCAG criterion', async () => {
      await mount(page('filter', `${INPUT}${LISTBOX}`, ''), 'artui-combobox');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('reports a label wrapped around the host', async () => {
      const host = await mount(
        `<label>City <artui-combobox filter><input>${LISTBOX}</artui-combobox></label>`,
        'artui-combobox',
      );

      expect(host.getAttribute(ERROR)).toContain('A <label> wraps the whole combobox');
    });

    it('reports a missing listbox', async () => {
      const host = await mount(page('filter', INPUT), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toContain('needs a <div role="listbox">');
    });

    it('reports a listbox without a name', async () => {
      const host = await mount(page('filter', `${INPUT}<div role="listbox">${OPTIONS}</div>`), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toBe('The listbox has no accessible name. Add aria-label or aria-labelledby.');
    });

    it('reports an option without text', async () => {
      const host = await mount(
        page('filter', `${INPUT}<div role="listbox" aria-label="Cities"><div role="option" data-value="x"><img src="" alt=""></div></div>`),
        'artui-combobox',
      );

      expect(host.getAttribute(ERROR)).toContain('data-value="x" has no text');
    });

    it('reports two options with the same value', async () => {
      const host = await mount(
        page('filter', `${INPUT}<div role="listbox" aria-label="Cities"><div role="option" data-value="b">Brussels</div><div role="option" data-value="b">Bruges</div></div>`),
        'artui-combobox',
      );

      expect(host.getAttribute(ERROR)).toContain('More than one option has the value "b"');
    });

    it('reports a group without a name', async () => {
      const host = await mount(
        page('filter', `${INPUT}<div role="listbox" aria-label="Cities"><div role="group"><div role="option">Brussels</div></div></div>`),
        'artui-combobox',
      );

      expect(host.getAttribute(ERROR)).toContain('role="group"');
    });

    it('reports results-message without {count}', async () => {
      const host = await mount(page('filter results-message="Results."'), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toContain('has no {count}');
    });

    it('reports a clear button without a name', async () => {
      const host = await mount(page('filter', `${INPUT}<button></button>${LISTBOX}`), 'artui-combobox');

      expect(host.getAttribute(ERROR)).toBe('The clear button has no accessible name. Add text, aria-label or aria-labelledby.');
    });

    it('warns that a short fixed list is a select', async () => {
      await mount(
        page('filter', `${INPUT}<div role="listbox" aria-label="Cities"><div role="option">Brussels</div><div role="option">Antwerp</div></div>`),
        'artui-combobox',
      );

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('Use <artui-select>'));
    });

    it('does not warn about a short list that takes free text', async () => {
      await mount(
        page('filter free-text', `${INPUT}<div role="listbox" aria-label="Cities"><div role="option">Brussels</div></div>`),
        'artui-combobox',
      );

      expect(warnSpy).not.toHaveBeenCalled();
    });

    it('does not warn about a short list the app filters', async () => {
      await mount(page('', `${INPUT}<div role="listbox" aria-label="People"><div role="option">Jane</div></div>`), 'artui-combobox');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});
