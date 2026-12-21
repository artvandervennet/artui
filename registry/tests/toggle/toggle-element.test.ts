import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/toggle/toggle-element';
import { PRESSED_CHANGE_EVENT } from '../../components/toggle/toggle-element';
import { flush, mount } from '../helpers';

import type { ArtuiToggleElement, PressedChangeDetail } from '../../components/toggle/toggle-element';

const ERROR = 'data-artui-error';
const BUTTON = '<button type="button">Like</button>';
const COUNT = '<span data-artui-count>12 likes</span>';

function page(host = '', inner = BUTTON): string {
  return `<artui-toggle ${host}>${inner}</artui-toggle>`;
}

function getButton(): HTMLButtonElement {
  return document.querySelector('artui-toggle button') as HTMLButtonElement;
}

function getCount(): HTMLElement {
  return document.querySelector('[data-artui-count]') as HTMLElement;
}

function getLiveRegion(host: Element): Element {
  return host.shadowRoot?.querySelector('[role="status"]') as Element;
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

describe('<artui-toggle>', () => {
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

  describe('state', () => {
    it('says aria-pressed="false" while the host has no pressed attribute', async () => {
      await mount(page(), 'artui-toggle');

      expect(getButton()).toHaveAttribute('aria-pressed', 'false');
    });

    it('says aria-pressed="true" while the host has pressed', async () => {
      await mount(page('pressed'), 'artui-toggle');

      expect(getButton()).toHaveAttribute('aria-pressed', 'true');
    });

    it('reads pressed="false" as not pressed', async () => {
      await mount(page('pressed="false"'), 'artui-toggle');

      expect(getButton()).toHaveAttribute('aria-pressed', 'false');
    });

    it('takes the state from the button when the host has no pressed attribute', async () => {
      const host = await mount<ArtuiToggleElement>(
        page('', '<button type="button" aria-pressed="true">Like</button>'),
        'artui-toggle',
      );

      expect(host.pressed).toBe(true);
    });

    it('sets type="button", so the toggle never submits a form', async () => {
      await mount(page('', '<button>Like</button>'), 'artui-toggle');

      expect(getButton()).toHaveAttribute('type', 'button');
    });

    it('follows the pressed property', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');

      host.pressed = true;
      await flush();

      expect(getButton()).toHaveAttribute('aria-pressed', 'true');
    });
  });

  describe('a press', () => {
    it('presses the toggle', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');

      await click(getButton());

      expect(host.pressed).toBe(true);
    });

    it('says the new state on the button', async () => {
      await mount(page(), 'artui-toggle');

      await click(getButton());

      expect(getButton()).toHaveAttribute('aria-pressed', 'true');
    });

    it('releases a pressed toggle', async () => {
      const host = await mount<ArtuiToggleElement>(page('pressed'), 'artui-toggle');

      await click(getButton());

      expect(host.pressed).toBe(false);
    });

    it('fires artui-pressed-change with the state the press asks for', async () => {
      const host = await mount(page(), 'artui-toggle');
      const details: PressedChangeDetail[] = [];
      host.addEventListener(PRESSED_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      await click(getButton());

      expect(details).toEqual([{ pressed: true }]);
    });

    it('keeps the state when artui-pressed-change is cancelled', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      host.addEventListener(PRESSED_CHANGE_EVENT, (event) => event.preventDefault());

      await click(getButton());

      expect(host.pressed).toBe(false);
    });

    it('keeps the state when the click is cancelled', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      getButton().addEventListener('click', (event) => event.preventDefault());

      await click(getButton());

      expect(host.pressed).toBe(false);
    });

    it('leaves the state to the app on a controlled toggle', async () => {
      const host = await mount<ArtuiToggleElement>(page('controlled'), 'artui-toggle');

      await click(getButton());

      expect(host.pressed).toBe(false);
    });

    it('still reports the press of a controlled toggle', async () => {
      const host = await mount(page('controlled'), 'artui-toggle');
      const details: PressedChangeDetail[] = [];
      host.addEventListener(PRESSED_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      await click(getButton());

      expect(details).toEqual([{ pressed: true }]);
    });

    it('fires nothing when the app sets pressed', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      const details: PressedChangeDetail[] = [];
      host.addEventListener(PRESSED_CHANGE_EVENT, (event) => details.push((event as CustomEvent).detail));

      host.pressed = true;
      await flush();

      expect(details).toEqual([]);
    });

    it('ignores a press on a button with aria-disabled="true"', async () => {
      const host = await mount<ArtuiToggleElement>(
        page('', '<button type="button" aria-disabled="true">Like</button>'),
        'artui-toggle',
      );

      await click(getButton());

      expect(host.pressed).toBe(false);
    });

    it('stops listening once it leaves the page', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      const button = getButton();
      host.remove();

      await click(button);

      expect(host.pressed).toBe(false);
    });
  });

  describe('pending', () => {
    it('marks the button aria-busy while pending', async () => {
      await mount(page('pending'), 'artui-toggle');

      expect(getButton()).toHaveAttribute('aria-busy', 'true');
    });

    it('drops aria-busy when pending ends', async () => {
      const host = await mount<ArtuiToggleElement>(page('pending'), 'artui-toggle');

      host.pending = false;
      await flush();

      expect(getButton()).not.toHaveAttribute('aria-busy');
    });

    it('keeps the button focusable while pending', async () => {
      await mount(page('pending'), 'artui-toggle');

      expect(getButton()).not.toHaveAttribute('disabled');
    });

    it('ignores a press while pending', async () => {
      const host = await mount<ArtuiToggleElement>(page('pending'), 'artui-toggle');

      await click(getButton());

      expect(host.pressed).toBe(false);
    });

    it("keeps a press while pending from the app's own click handler", async () => {
      await mount(page('pending'), 'artui-toggle');
      const handler = vi.fn();
      getButton().addEventListener('click', handler);

      await click(getButton());

      expect(handler).not.toHaveBeenCalled();
    });
  });

  describe('the count', () => {
    it('describes the button with the count', async () => {
      await mount(page('', BUTTON + COUNT), 'artui-toggle');

      expect(getButton()).toHaveAccessibleDescription('12 likes');
    });

    it('keeps the descriptions the button already had', async () => {
      await mount(
        `<p id="hint">Only friends see it.</p>${page('', `<button type="button" aria-describedby="hint">Like</button>${COUNT}`)}`,
        'artui-toggle',
      );

      expect(getButton()).toHaveAccessibleDescription('Only friends see it. 12 likes');
    });

    it('announces a count the press changed', async () => {
      const host = await mount(page('', BUTTON + COUNT), 'artui-toggle');

      getButton().click();
      getCount().textContent = '13 likes';

      expect(await announced(host)).toBe('13 likes');
    });

    it('stays silent about a count other people changed', async () => {
      const host = await mount(page('', BUTTON + COUNT), 'artui-toggle');

      getCount().textContent = '13 likes';

      expect(await announced(host)).toBe('');
    });

    it('announces a count the app changes in a later task, as React does', async () => {
      const host = await mount(page('', BUTTON + COUNT), 'artui-toggle');
      await click(getButton());

      getCount().textContent = '13 likes';

      expect(await announced(host)).toBe('13 likes');
    });

    it('stays silent about a count that changes after the press is over', async () => {
      const host = await mount(page('', BUTTON + COUNT), 'artui-toggle');
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
      getButton().click();
      await vi.advanceTimersByTimeAsync(1000);
      vi.useRealTimers();

      getCount().textContent = '14 likes';

      expect(await announced(host)).toBe('');
    });

    it('announces the count once per press', async () => {
      const host = await mount<ArtuiToggleElement>(page('', BUTTON + COUNT), 'artui-toggle');
      getButton().click();
      host.pending = true;
      getCount().textContent = '13 likes';
      await flush();

      getCount().textContent = '15 likes';

      expect(await announced(host)).toBe('13 likes');
    });

    it('announces a count that changes while the press is pending', async () => {
      const host = await mount<ArtuiToggleElement>(page('', BUTTON + COUNT), 'artui-toggle');
      getButton().click();
      host.pending = true;
      await flush();

      getCount().textContent = '13 likes';

      expect(await announced(host)).toBe('13 likes');
    });
  });

  describe('a failed save', () => {
    it('announces rollback-message when pending ends with the state from before the press', async () => {
      const host = await mount<ArtuiToggleElement>(page('rollback-message="Like not saved"'), 'artui-toggle');
      getButton().click();
      host.pending = true;
      await flush();

      host.pressed = false;
      host.pending = false;

      expect(await announced(host)).toBe('Like not saved');
    });

    it('announces "Change not saved" without rollback-message', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      getButton().click();
      host.pending = true;
      await flush();

      host.pressed = false;
      host.pending = false;

      expect(await announced(host)).toBe('Change not saved');
    });

    it('announces the failure when the app sets pending in a later task', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      await click(getButton());
      host.pending = true;
      await flush();

      host.pressed = false;
      host.pending = false;

      expect(await announced(host)).toBe('Change not saved');
    });

    it('announces the failure of a controlled toggle that never changed', async () => {
      const host = await mount<ArtuiToggleElement>(page('controlled'), 'artui-toggle');
      getButton().click();
      host.pending = true;
      await flush();

      host.pending = false;

      expect(await announced(host)).toBe('Change not saved');
    });

    it('announces the failure instead of the count it put back', async () => {
      const host = await mount<ArtuiToggleElement>(page('', BUTTON + COUNT), 'artui-toggle');
      getButton().click();
      host.pending = true;
      getCount().textContent = '13 likes';
      await flush();

      host.pressed = false;
      host.pending = false;
      getCount().textContent = '12 likes';

      expect(await announced(host)).toBe('Change not saved');
    });

    it('stays silent when pending ends with the new state', async () => {
      const host = await mount<ArtuiToggleElement>(page(), 'artui-toggle');
      getButton().click();
      host.pending = true;
      await flush();

      host.pending = false;

      expect(await announced(host)).toBe('');
    });

    it('stays silent when the app changes the state while pending without a press', async () => {
      const host = await mount<ArtuiToggleElement>(page('pressed pending'), 'artui-toggle');

      host.pressed = false;
      host.pending = false;

      expect(await announced(host)).toBe('');
    });
  });

  describe('misuse', () => {
    it('reports nothing on correct markup', async () => {
      const host = await mount(page('', BUTTON + COUNT), 'artui-toggle');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a missing button', async () => {
      const host = await mount(page('', '<span>Like</span>'), 'artui-toggle');

      expect(host.getAttribute(ERROR)).toContain('Put one <button type="button">');
    });

    it('reports a second button', async () => {
      const host = await mount(page('', `${BUTTON}<button type="button">Boost</button>`), 'artui-toggle');

      expect(host.getAttribute(ERROR)).toContain('one button');
    });

    it('reports an icon button without a name', async () => {
      const host = await mount(
        page('', '<button type="button"><svg aria-hidden="true"></svg></button>'),
        'artui-toggle',
      );

      expect(host.getAttribute(ERROR)).toContain('has no accessible name');
    });

    it('reports visible text that aria-label hides', async () => {
      const host = await mount(page('', '<button type="button" aria-label="Like">Liked</button>'), 'artui-toggle');

      expect(host.getAttribute(ERROR)).toContain('both text and aria-label');
    });

    it('reports a name that changes with the state', async () => {
      const host = await mount(page(), 'artui-toggle');

      getButton().click();
      getButton().textContent = 'Liked';
      await flush();

      expect(host.getAttribute(ERROR)).toContain('changed from "Like" to "Liked"');
    });

    it('reports a name that says the state', async () => {
      const host = await mount(page('', '<button type="button">Mute on</button>'), 'artui-toggle');

      expect(host.getAttribute(ERROR)).toContain('ends in "on"');
    });

    it('reports a count inside the button', async () => {
      const host = await mount(page('', `<button type="button">Like ${COUNT}</button>`), 'artui-toggle');

      expect(host.getAttribute(ERROR)).toContain('The count is inside the button');
    });

    it('cites WCAG 4.1.2 for a name that changes', async () => {
      await mount(page(), 'artui-toggle');

      getButton().click();
      getButton().textContent = 'Liked';
      await flush();

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });

    it('warns about a toggle that should be a form value', async () => {
      await mount(`<form>${page('', '<button type="button" name="newsletter">Newsletter</button>')}</form>`, 'artui-toggle');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('use a checkbox'));
    });

    it('does not warn about a named button outside a form', async () => {
      await mount(page('', '<button type="button" name="newsletter">Newsletter</button>'), 'artui-toggle');

      expect(warnSpy).not.toHaveBeenCalled();
    });
  });
});
