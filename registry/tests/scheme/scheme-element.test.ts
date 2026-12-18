import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/scheme/scheme-element';
import { flush, mount } from '../helpers';
import { resetPage, useJsdomStorage } from './scheme-helpers';

import type { ArtuiSchemeElement } from '../../components/scheme/scheme-element';

const ERROR = 'data-artui-error';
const BUTTON_CONTENT =
  '<span aria-hidden="true">◐</span>' +
  '<span data-artui-when="auto">System</span><span data-artui-when="light">Light</span><span data-artui-when="dark">Dark</span>';
const RADIOS =
  '<label><input type="radio" name="scheme" value="auto"> System</label>' +
  '<label><input type="radio" name="scheme" value="light"> Light</label>' +
  '<label><input type="radio" name="scheme" value="dark"> Dark</label>';

function cycle(host = '', content = BUTTON_CONTENT): string {
  return `<artui-scheme ${host}><button type="button">${content}</button></artui-scheme>`;
}

function choice(host = '', radios = RADIOS, legend = '<legend>Colour scheme</legend>', fieldset = ''): string {
  return `<artui-scheme ${host}><fieldset ${fieldset}>${legend}${radios}</fieldset></artui-scheme>`;
}

function getRoot(): HTMLElement {
  return document.documentElement;
}

function getButton(): HTMLButtonElement {
  return document.querySelector('artui-scheme button') as HTMLButtonElement;
}

function getRadio(value: string): HTMLInputElement {
  return document.querySelector(`input[value="${value}"]`) as HTMLInputElement;
}

function getMeta(): HTMLMetaElement {
  return document.querySelector('meta[name="color-scheme"]') as HTMLMetaElement;
}

async function press(): Promise<void> {
  getButton().click();
  await flush();
}

function dispatchStorage(key: string, newValue: string | null): void {
  window.dispatchEvent(new StorageEvent('storage', { key, newValue }));
}

describe('<artui-scheme>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    useJsdomStorage();
    document.head.innerHTML = '<meta name="color-scheme" content="light dark">';
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.restoreAllMocks();
    resetPage();
  });

  describe('reading the scheme', () => {
    it('shows the scheme <html> has', async () => {
      getRoot().setAttribute('data-scheme', 'dark');

      const host = await mount(cycle(), 'artui-scheme');

      expect(host).toHaveAttribute('data-scheme', 'dark');
    });

    it('reads a page without the attribute as following the system', async () => {
      const host = await mount(cycle(), 'artui-scheme');

      expect(host).toHaveAttribute('data-scheme', 'auto');
    });

    it('reads a value that is not a scheme as following the system', async () => {
      getRoot().setAttribute('data-scheme', 'sepia');

      const host = await mount(cycle(), 'artui-scheme');

      expect(host).toHaveAttribute('data-scheme', 'auto');
    });

    it('reads the attribute named by attribute', async () => {
      getRoot().setAttribute('data-mode', 'light');

      const host = await mount(cycle('attribute="data-mode"'), 'artui-scheme');

      expect(host).toHaveAttribute('data-scheme', 'light');
    });

    it('follows the attribute named by attribute after it changes', async () => {
      const host = await mount(cycle(), 'artui-scheme');
      host.setAttribute('attribute', 'data-mode');
      await flush();

      getRoot().setAttribute('data-mode', 'dark');
      await flush();

      expect(host).toHaveAttribute('data-scheme', 'dark');
    });

    it('exposes the scheme as a property', async () => {
      getRoot().setAttribute('data-scheme', 'light');

      const host = await mount<ArtuiSchemeElement>(cycle(), 'artui-scheme');

      expect(host.scheme).toBe('light');
    });

    it('follows a change script makes to <html>', async () => {
      const host = await mount(cycle(), 'artui-scheme');

      getRoot().setAttribute('data-scheme', 'dark');
      await flush();

      expect(host).toHaveAttribute('data-scheme', 'dark');
    });
  });

  describe('cycle button', () => {
    it('names the current scheme and the next one', async () => {
      await mount(cycle(), 'artui-scheme');

      expect(getButton()).toHaveAccessibleName('Colour scheme: System. Switch to Light.');
    });

    it('moves from auto to light', async () => {
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('moves from light to dark', async () => {
      getRoot().setAttribute('data-scheme', 'light');
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getRoot()).toHaveAttribute('data-scheme', 'dark');
    });

    it('moves from dark back to auto', async () => {
      getRoot().setAttribute('data-scheme', 'dark');
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getRoot()).toHaveAttribute('data-scheme', 'auto');
    });

    it('renames itself after a press', async () => {
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getButton()).toHaveAccessibleName('Colour scheme: Light. Switch to Dark.');
    });

    it('takes its sentence from button-label', async () => {
      await mount(cycle('button-label="Kleurschema {scheme}, kies {next}"'), 'artui-scheme');

      expect(getButton()).toHaveAccessibleName('Kleurschema System, kies Light');
    });

    it('takes the scheme names from auto-label, light-label and dark-label', async () => {
      const host = 'auto-label="Systeem" light-label="Licht" dark-label="Donker"';
      await mount(cycle(host, '<span data-artui-when="auto">Systeem</span><span data-artui-when="light">Licht</span>'), 'artui-scheme');

      expect(getButton()).toHaveAccessibleName('Colour scheme: Systeem. Switch to Licht.');
    });

    it('works from the keyboard as a native button', async () => {
      await mount(cycle(), 'artui-scheme');

      getButton().dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 0 }));
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });
  });

  describe('choice', () => {
    it('checks the radio of the current scheme', async () => {
      getRoot().setAttribute('data-scheme', 'dark');

      await mount(choice(), 'artui-scheme');

      expect(getRadio('dark')).toBeChecked();
    });

    it('applies the radio the user checks', async () => {
      await mount(choice(), 'artui-scheme');

      getRadio('light').click();
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    // A user's click checks the radio before `change` fires; an update in between must not undo it.
    it('leaves the radio being checked alone when another attribute of <html> changes', async () => {
      await mount(choice(), 'artui-scheme');
      getRadio('light').checked = true;

      getRoot().setAttribute('data-other', 'x');
      await flush();
      getRoot().removeAttribute('data-other');

      expect(getRadio('light')).toBeChecked();
    });

    it('leaves the radio being checked alone when its markup changes', async () => {
      const host = await mount(choice(), 'artui-scheme');
      getRadio('light').checked = true;

      host.querySelector('legend')?.setAttribute('class', 'changed');
      await flush();

      expect(getRadio('light')).toBeChecked();
    });

    it('checks the current scheme in radios that replace the old ones', async () => {
      getRoot().setAttribute('data-scheme', 'dark');
      const host = await mount(choice(), 'artui-scheme');

      host.querySelector('fieldset')?.replaceWith(Object.assign(document.createElement('div'), { innerHTML: `<fieldset><legend>Colour scheme</legend>${RADIOS}</fieldset>` }).firstElementChild as Element);
      await flush();

      expect(getRadio('dark')).toBeChecked();
    });

    it('moves the check when the scheme changes elsewhere', async () => {
      await mount(choice(), 'artui-scheme');

      getRoot().setAttribute('data-scheme', 'light');
      await flush();

      expect(getRadio('light')).toBeChecked();
    });
  });

  describe('the page', () => {
    it('pins the color-scheme meta to a chosen scheme', async () => {
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getMeta()).toHaveAttribute('content', 'light');
    });

    it('sets the color-scheme meta to both schemes for auto', async () => {
      getRoot().setAttribute('data-scheme', 'dark');
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getMeta()).toHaveAttribute('content', 'light dark');
    });

    it('brings the meta in line with the scheme on load', async () => {
      getRoot().setAttribute('data-scheme', 'dark');

      await mount(cycle(), 'artui-scheme');

      expect(getMeta()).toHaveAttribute('content', 'dark');
    });

    it('works on a page without a color-scheme meta', async () => {
      document.head.innerHTML = '';
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('writes the attribute named by attribute', async () => {
      await mount(cycle('attribute="data-mode"'), 'artui-scheme');

      await press();

      expect(getRoot()).toHaveAttribute('data-mode', 'light');
    });

    it('keeps every switch on the page in step', async () => {
      document.body.innerHTML = `${cycle()}${choice()}`;
      await flush();

      getButton().click();
      await flush();

      expect(getRadio('light')).toBeChecked();
    });
  });

  describe('change event', () => {
    it('fires artui-scheme-change with the new scheme', async () => {
      const host = await mount(cycle(), 'artui-scheme');
      const listener = vi.fn();
      host.addEventListener('artui-scheme-change', (event) => listener((event as CustomEvent).detail));

      await press();

      expect(listener).toHaveBeenCalledWith({ scheme: 'light' });
    });

    it('fires on every switch, also one the user did not touch', async () => {
      document.body.innerHTML = `${cycle()}${choice()}`;
      await flush();
      const other = document.querySelectorAll('artui-scheme')[1] as HTMLElement;
      const listener = vi.fn();
      other.addEventListener('artui-scheme-change', (event) => listener((event as CustomEvent).detail));

      getButton().click();
      await flush();

      expect(listener).toHaveBeenCalledWith({ scheme: 'light' });
    });

    it('does not fire for the scheme it finds on load', async () => {
      const listener = vi.fn();
      document.addEventListener('artui-scheme-change', listener);

      await mount(cycle(), 'artui-scheme');
      document.removeEventListener('artui-scheme-change', listener);

      expect(listener).not.toHaveBeenCalled();
    });
  });

  describe('remember', () => {
    it('saves the choice', async () => {
      await mount(cycle('remember'), 'artui-scheme');

      await press();

      expect(localStorage.getItem('artui-scheme')).toBe('light');
    });

    it('saves auto as a choice of its own', async () => {
      getRoot().setAttribute('data-scheme', 'dark');
      await mount(cycle('remember'), 'artui-scheme');

      await press();

      expect(localStorage.getItem('artui-scheme')).toBe('auto');
    });

    it('saves under storage-key', async () => {
      await mount(cycle('remember storage-key="site-scheme"'), 'artui-scheme');

      await press();

      expect(localStorage.getItem('site-scheme')).toBe('light');
    });

    it('saves nothing without remember', async () => {
      await mount(cycle(), 'artui-scheme');

      await press();

      expect(localStorage.getItem('artui-scheme')).toBeNull();
    });

    it('applies the saved choice on load', async () => {
      localStorage.setItem('artui-scheme', 'dark');

      await mount(cycle('remember'), 'artui-scheme');

      expect(getRoot()).toHaveAttribute('data-scheme', 'dark');
    });

    it('does not fire a change for the saved choice it applies on load', async () => {
      localStorage.setItem('artui-scheme', 'dark');
      const listener = vi.fn();
      document.addEventListener('artui-scheme-change', listener);

      await mount(cycle('remember'), 'artui-scheme');
      document.removeEventListener('artui-scheme-change', listener);

      expect(listener).not.toHaveBeenCalled();
    });

    it('still switches when storage throws', async () => {
      vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
        throw new DOMException('Blocked', 'SecurityError');
      });
      await mount(cycle('remember'), 'artui-scheme');

      await press();

      expect(getRoot()).toHaveAttribute('data-scheme', 'light');
    });

    it('still loads when reading storage throws', async () => {
      vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
        throw new DOMException('Blocked', 'SecurityError');
      });

      const host = await mount(cycle('remember'), 'artui-scheme');

      expect(host).toHaveAttribute('data-scheme', 'auto');
    });

    it('follows a choice made in another tab', async () => {
      await mount(cycle('remember'), 'artui-scheme');

      dispatchStorage('artui-scheme', 'dark');
      await flush();

      expect(getRoot()).toHaveAttribute('data-scheme', 'dark');
    });

    it('ignores another tab writing another key', async () => {
      await mount(cycle('remember'), 'artui-scheme');

      dispatchStorage('other-key', 'dark');
      await flush();

      expect(getRoot()).not.toHaveAttribute('data-scheme');
    });

    it('ignores another tab writing a value that is not a scheme', async () => {
      await mount(cycle('remember'), 'artui-scheme');

      dispatchStorage('artui-scheme', 'sepia');
      await flush();

      expect(getRoot()).not.toHaveAttribute('data-scheme');
    });

    it('ignores other tabs without remember', async () => {
      await mount(cycle(), 'artui-scheme');

      dispatchStorage('artui-scheme', 'dark');
      await flush();

      expect(getRoot()).not.toHaveAttribute('data-scheme');
    });

    it('stops listening once removed', async () => {
      const host = await mount(cycle('remember'), 'artui-scheme');
      host.remove();

      dispatchStorage('artui-scheme', 'dark');
      await flush();

      expect(getRoot()).not.toHaveAttribute('data-scheme');
    });
  });

  describe('misuse in development', () => {
    it('accepts a complete cycle button', async () => {
      const host = await mount(cycle(), 'artui-scheme');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts an icon-only cycle button', async () => {
      const host = await mount(cycle('', '<svg aria-hidden="true"></svg>'), 'artui-scheme');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a complete choice', async () => {
      const host = await mount(choice(), 'artui-scheme');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('accepts a fieldset named by aria-labelledby', async () => {
      const host = await mount(
        `<h2 id="scheme-heading">Appearance</h2>${choice('', RADIOS, '', 'aria-labelledby="scheme-heading"')}`,
        'artui-scheme',
      );

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host with neither a button nor a fieldset', async () => {
      const host = await mount('<artui-scheme><span>Theme</span></artui-scheme>', 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/<button type="button"> or a <fieldset>/);
    });

    it('reports an empty button', async () => {
      const host = await mount(cycle('', ''), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/button is empty/);
    });

    it('reports visible button text its name does not contain', async () => {
      const host = await mount(cycle('', 'Theme'), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/shows "Theme"/);
    });

    it('reports a button-label without {scheme}', async () => {
      const host = await mount(cycle('button-label="Switch theme"', '<svg aria-hidden="true"></svg>'), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/\{scheme\}/);
    });

    it('reports an aria-labelledby on the button', async () => {
      const host = await mount(
        '<span id="theme">Theme</span><artui-scheme><button type="button" aria-labelledby="theme"><svg aria-hidden="true"></svg></button></artui-scheme>',
        'artui-scheme',
      );

      expect(host.getAttribute(ERROR)).toMatch(/aria-labelledby/);
    });

    it('reports a fieldset without radios', async () => {
      const host = await mount(choice('', ''), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/radio for auto/);
    });

    it('reports a radio with another value', async () => {
      const radios = RADIOS.replace('value="dark"', 'value="sepia"');

      const host = await mount(choice('', radios), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/value="sepia"/);
    });

    it('reports a missing scheme', async () => {
      const radios = RADIOS.replace('value="dark"', 'value="light"');

      const host = await mount(choice('', radios), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/radio for dark/);
    });

    it('reports a fieldset without a legend', async () => {
      const host = await mount(choice('', RADIOS, ''), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/<legend>/);
    });

    it('reports a legend that says nothing', async () => {
      const host = await mount(choice('', RADIOS, '<legend> </legend>'), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/<legend>/);
    });

    it('reports radios without a shared name', async () => {
      const radios = RADIOS.replace('name="scheme" value="dark"', 'name="mode" value="dark"');

      const host = await mount(choice('', radios), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/same name/);
    });

    it('reports a radio without a label', async () => {
      const radios = RADIOS.replace('<label><input type="radio" name="scheme" value="dark"> Dark</label>', '<input type="radio" name="scheme" value="dark">');

      const host = await mount(choice('', radios), 'artui-scheme');

      expect(host.getAttribute(ERROR)).toMatch(/radio for "dark" has no accessible name/);
    });

    it('logs the WCAG criterion', async () => {
      await mount(choice('', RADIOS, ''), 'artui-scheme');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.1]'));
    });

    it('clears the report once a legend is added', async () => {
      const host = await mount(choice('', RADIOS, ''), 'artui-scheme');

      host.querySelector('fieldset')?.prepend(Object.assign(document.createElement('legend'), { textContent: 'Colour scheme' }));
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('registration', () => {
    it('can be loaded a second time without throwing', async () => {
      vi.resetModules();

      await expect(import('../../components/scheme/scheme-element')).resolves.toBeDefined();
    });
  });
});
