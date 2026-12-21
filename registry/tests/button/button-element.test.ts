import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/button/button-element';
import { flush, mount } from '../helpers';

import type { ArtuiButtonElement } from '../../components/button/button-element';

const ERROR = 'data-artui-error';
const ICON = '<svg viewBox="0 0 24 24"><path d="M0 0h24v24H0z"/></svg>';

function page(host = '', inner = '<button>Save</button>'): string {
  return `<artui-button ${host}>${inner}</artui-button>`;
}

function getButton(): HTMLButtonElement {
  return document.querySelector('artui-button button') as HTMLButtonElement;
}

function getLiveRegion(host: Element): Element {
  return host.shadowRoot?.querySelector('[role="status"]') as Element;
}

/** Lets the announcement, written a microtask after the region is cleared, land. */
async function announced(host: Element): Promise<string> {
  await flush();
  return getLiveRegion(host).textContent ?? '';
}

async function setPending(host: ArtuiButtonElement, value: boolean): Promise<void> {
  host.pending = value;
  await flush();
}

describe('<artui-button>', () => {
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

  describe('type', () => {
    it('adds type="button" when the author left type out, so it never submits by accident', async () => {
      await mount(page(), 'artui-button');

      expect(getButton()).toHaveAttribute('type', 'button');
    });

    it('keeps type="submit"', async () => {
      await mount(page('', '<button type="submit">Save</button>'), 'artui-button');

      expect(getButton()).toHaveAttribute('type', 'submit');
    });

    it('keeps type="reset"', async () => {
      await mount(page('', '<button type="reset">Clear</button>'), 'artui-button');

      expect(getButton()).toHaveAttribute('type', 'reset');
    });
  });

  describe('icons', () => {
    it('hides an icon in the button from screen readers', async () => {
      await mount(page('', `<button aria-label="Delete">${ICON}</button>`), 'artui-button');

      expect(getButton().querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    });

    it('leaves an icon inside an element that is already hidden alone', async () => {
      await mount(page('', `<button aria-label="Delete"><span aria-hidden="true">${ICON}</span></button>`), 'artui-button');

      expect(getButton().querySelector('svg')).not.toHaveAttribute('aria-hidden');
    });
  });

  describe('pending', () => {
    it('marks the button aria-disabled while pending', async () => {
      await mount(page('pending'), 'artui-button');

      expect(getButton()).toHaveAttribute('aria-disabled', 'true');
    });

    it('drops aria-disabled when pending ends', async () => {
      const host = await mount<ArtuiButtonElement>(page('pending'), 'artui-button');

      await setPending(host, false);

      expect(getButton()).not.toHaveAttribute('aria-disabled');
    });

    it('keeps an aria-disabled the author wrote when pending ends', async () => {
      const host = await mount<ArtuiButtonElement>(page('', '<button aria-disabled="true">Save</button>'), 'artui-button');
      await setPending(host, true);

      await setPending(host, false);

      expect(getButton()).toHaveAttribute('aria-disabled', 'true');
    });

    it('reads pending="false" as not pending', async () => {
      await mount(page('pending="false"'), 'artui-button');

      expect(getButton()).not.toHaveAttribute('aria-disabled');
    });

    it('keeps the button out of the disabled state, so it keeps focus', async () => {
      await mount(page('pending'), 'artui-button');

      expect(getButton()).toBeEnabled();
    });

    it('keeps focus on the button after pending ends', async () => {
      const host = await mount<ArtuiButtonElement>(page(), 'artui-button');
      getButton().focus();
      await setPending(host, true);

      await setPending(host, false);

      expect(document.activeElement).toBe(getButton());
    });

    it('ignores a click while pending', async () => {
      await mount(page('pending'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);

      getButton().click();

      expect(onClick).not.toHaveBeenCalled();
    });

    it('ignores Enter while pending', async () => {
      await mount(page('pending'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);
      getButton().focus();

      await userEvent.keyboard('{Enter}');

      expect(onClick).not.toHaveBeenCalled();
    });

    it('ignores Space while pending', async () => {
      await mount(page('pending'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);
      getButton().focus();

      await userEvent.keyboard(' ');

      expect(onClick).not.toHaveBeenCalled();
    });

    it('does not submit its form while pending', async () => {
      await mount(`<form>${page('pending', '<button type="submit">Save</button>')}</form>`, 'artui-button');
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      document.querySelector('form')?.addEventListener('submit', onSubmit);

      getButton().click();

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('does not submit its form on Enter in a field of the form while pending', async () => {
      await mount(
        `<form><label for="q">Name</label><input id="q">${page('pending', '<button type="submit">Save</button>')}</form>`,
        'artui-button',
      );
      const onSubmit = vi.fn((event: Event) => event.preventDefault());
      document.querySelector('form')?.addEventListener('submit', onSubmit);
      (document.getElementById('q') as HTMLInputElement).focus();

      await userEvent.keyboard('{Enter}');

      expect(onSubmit).not.toHaveBeenCalled();
    });

    it('lets a click through again once pending ends', async () => {
      const host = await mount<ArtuiButtonElement>(page('pending'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);
      await setPending(host, false);

      getButton().click();

      expect(onClick).toHaveBeenCalledOnce();
    });

    it('says nothing when pending begins without pending-label', async () => {
      const host = await mount<ArtuiButtonElement>(page(), 'artui-button');

      await setPending(host, true);

      expect(await announced(host)).toBe('');
    });

    it('says nothing when pending-label holds only spaces', async () => {
      const host = await mount<ArtuiButtonElement>(page('pending-label="  "'), 'artui-button');

      await setPending(host, true);

      expect(await announced(host)).toBe('');
    });

    it('announces pending-label when pending begins', async () => {
      const host = await mount<ArtuiButtonElement>(page('pending-label="Saving draft"'), 'artui-button');

      await setPending(host, true);

      expect(await announced(host)).toBe('Saving draft');
    });

    it('stays silent about a button that was pending when the page loaded', async () => {
      const host = await mount(page('pending pending-label="Saving draft"'), 'artui-button');

      expect(await announced(host)).toBe('');
    });

    it('clears the announcement when pending ends', async () => {
      const host = await mount<ArtuiButtonElement>(page('pending-label="Saving draft"'), 'artui-button');
      await setPending(host, true);

      await setPending(host, false);

      expect(await announced(host)).toBe('');
    });

    it('announces only once while pending', async () => {
      const host = await mount<ArtuiButtonElement>(page('pending-label="Saving draft"'), 'artui-button');
      await setPending(host, true);
      await announced(host);
      getLiveRegion(host).textContent = '';

      host.setAttribute('pending-label', 'Still saving');
      await flush();

      expect(await announced(host)).toBe('');
    });
  });

  describe('disabled but focusable', () => {
    it('ignores a click on a button with aria-disabled="true"', async () => {
      await mount(page('', '<button aria-disabled="true">Save</button>'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);

      getButton().click();

      expect(onClick).not.toHaveBeenCalled();
    });

    it('ignores Enter on a button with aria-disabled="true"', async () => {
      await mount(page('', '<button aria-disabled="true">Save</button>'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);
      getButton().focus();

      await userEvent.keyboard('{Enter}');

      expect(onClick).not.toHaveBeenCalled();
    });

    it('keeps a button with aria-disabled="true" in the tab order', async () => {
      await mount(`<a href="#a">Before</a>${page('', '<button aria-disabled="true">Save</button>')}`, 'artui-button');
      (document.querySelector('a') as HTMLElement).focus();

      await userEvent.tab();

      expect(document.activeElement).toBe(getButton());
    });

    it('lets a click through on a button with aria-disabled="false"', async () => {
      await mount(page('', '<button aria-disabled="false">Save</button>'), 'artui-button');
      const onClick = vi.fn();
      getButton().addEventListener('click', onClick);

      getButton().click();

      expect(onClick).toHaveBeenCalledOnce();
    });
  });

  describe('misuse', () => {
    it('reports nothing on correct markup', async () => {
      const host = await mount(page(), 'artui-button');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing on an icon button named by aria-label', async () => {
      const host = await mount(page('', `<button aria-label="Delete">${ICON}</button>`), 'artui-button');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('leaves the name of an icon button to a label tooltip around it, defined or not', async () => {
      await mount(
        `<artui-tooltip kind="label">${page('', `<button>${ICON}</button>`)}<span role="tooltip" popover="manual">Delete list</span></artui-tooltip>`,
        'artui-tooltip',
      );

      expect(document.querySelector('artui-button')).not.toHaveAttribute(ERROR);
    });

    it('reports a missing button', async () => {
      const host = await mount(page('', ''), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('Put one <button>');
    });

    it('reports a link used as the button', async () => {
      const host = await mount(page('', '<a href="/new">New list</a>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('A link that looks like a button');
    });

    it('reports a div used as the button', async () => {
      const host = await mount(page('', '<div>Save</div>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('Put one <button>');
    });

    it('reports role="button" on another element', async () => {
      const host = await mount(page('', '<div role="button" tabindex="0">Save</div>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('role="button"');
    });

    it('reports a second button', async () => {
      const host = await mount(page('', '<button>Save</button><button>Cancel</button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('one <button>');
    });

    it('reports a button wrapped in another element', async () => {
      const host = await mount(page('', '<span><button>Save</button></span>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('directly inside');
    });

    it('reports a link inside the button', async () => {
      const host = await mount(page('', '<button>Save <a href="/help">help</a></button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('inside the button');
    });

    it('reports an input inside the button', async () => {
      const host = await mount(page('', '<button><input type="checkbox" aria-label="All"> Select</button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('inside the button');
    });

    it('reports an icon button without a name', async () => {
      const host = await mount(page('', `<button>${ICON}</button>`), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports an icon whose only name is an svg title, which the element hides', async () => {
      const host = await mount(page('', '<button><svg><title>Delete</title></svg></button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports visible text that aria-label hides', async () => {
      const host = await mount(page('', '<button aria-label="Save the list">Save</button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('both text and aria-label');
    });

    it('reports aria-label together with aria-labelledby', async () => {
      const host = await mount(
        `<span id="l">Delete</span>${page('', `<button aria-label="Delete" aria-labelledby="l">${ICON}</button>`)}`,
        'artui-button',
      );

      expect(host.getAttribute(ERROR)).toContain('both aria-label and aria-labelledby');
    });

    it('reports a placeholder name such as "icon"', async () => {
      const host = await mount(page('', `<button aria-label="icon">${ICON}</button>`), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('says nothing');
    });

    it('reports "Button" as the name', async () => {
      const host = await mount(page('', '<button>Button</button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('says nothing');
    });

    it('reports "Click here" as the name', async () => {
      const host = await mount(page('', '<button>Click here</button>'), 'artui-button');

      expect(host.getAttribute(ERROR)).toContain('says nothing');
    });

    it('cites WCAG 4.1.2 for a missing name', async () => {
      await mount(page('', `<button>${ICON}</button>`), 'artui-button');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('warns about nothing on correct markup', async () => {
      await mount(page(), 'artui-button');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });

  describe('a plain button', () => {
    it('gets no aria-pressed', async () => {
      await mount(page(), 'artui-button');

      expect(getButton()).not.toHaveAttribute('aria-pressed');
    });

    it('stays a plain button after a press', async () => {
      await mount(page(), 'artui-button');

      getButton().click();
      await flush();

      expect(getButton()).not.toHaveAttribute('aria-pressed');
    });

    it('gets no aria-busy while pending', async () => {
      await mount(page('pending'), 'artui-button');

      expect(getButton()).not.toHaveAttribute('aria-busy');
    });
  });
});
