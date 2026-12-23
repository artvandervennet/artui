import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ArtuiDisclosureElement } from '../../components/disclosure/disclosure-element';
import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';

import type { DisclosureOpenChangeDetail } from '../../components/disclosure/disclosure-element';

const ERROR = 'data-artui-error';
const TAG = 'artui-disclosure';

function disclosure(inner: string, hostAttributes = ''): string {
  return `<artui-disclosure${hostAttributes}>${inner}</artui-disclosure>`;
}

function details(summary: string, detailsAttributes = '', content = '<p>More filters</p>'): string {
  return `<details${detailsAttributes}><summary>${summary}</summary>${content}</details>`;
}

const SHOW_MORE = disclosure(details('Show filters'));
const SWAP = '<span data-artui-when="closed">Show more</span><span data-artui-when="open">Show less</span>';

function headingShape(buttonAttributes = '', panelAttributes = ''): string {
  return disclosure(
    `<h3><button type="button" commandfor="filters" command="--toggle"${buttonAttributes}>Filters</button></h3>` +
      `<div id="filters"${panelAttributes}><p>Colour, size</p></div>`,
  );
}

function getDetails(host: HTMLElement): HTMLDetailsElement {
  return host.querySelector('details') as HTMLDetailsElement;
}

function getSummary(host: HTMLElement): HTMLElement {
  return host.querySelector('summary') as HTMLElement;
}

function getButton(host: HTMLElement): HTMLButtonElement {
  return host.querySelector('button') as HTMLButtonElement;
}

function getPanel(host: HTMLElement): HTMLElement {
  return host.querySelector('#filters') as HTMLElement;
}

async function click(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

async function setHostOpen(host: HTMLElement, isOpen: boolean): Promise<void> {
  host.toggleAttribute('open', isOpen);
  await flush();
}

function recordOpenChanges(target: EventTarget): boolean[] {
  const changes: boolean[] = [];
  target.addEventListener('artui-open-change', (event) => {
    changes.push((event as CustomEvent<DisclosureOpenChangeDetail>).detail.open);
  });
  return changes;
}

describe('<artui-disclosure>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('open state with <details>', () => {
    it('leaves a closed <details> closed', async () => {
      const host = await mount(SHOW_MORE, TAG);

      expect(getDetails(host).open).toBe(false);
    });

    it('writes open on the host when the <details> starts open', async () => {
      const host = await mount(disclosure(details('Show filters', ' open')), TAG);

      expect(host).toHaveAttribute('open');
    });

    it('opens the <details> when the host starts with open', async () => {
      const host = await mount(disclosure(details('Show filters'), ' open'), TAG);

      expect(getDetails(host).open).toBe(true);
    });

    it('opens the <details> when the host gets open', async () => {
      const host = await mount(SHOW_MORE, TAG);

      await setHostOpen(host, true);

      expect(getDetails(host).open).toBe(true);
    });

    it('closes the <details> when the host loses open', async () => {
      const host = await mount(disclosure(details('Show filters', ' open')), TAG);

      await setHostOpen(host, false);

      expect(getDetails(host).open).toBe(false);
    });

    it('writes open on the host when the user opens the <details>', async () => {
      const host = await mount(SHOW_MORE, TAG);

      await click(getSummary(host));

      expect(host).toHaveAttribute('open');
    });

    it('removes open from the host when the user closes the <details>', async () => {
      const host = await mount(disclosure(details('Show filters', ' open')), TAG);

      await click(getSummary(host));

      expect(host).not.toHaveAttribute('open');
    });

    it('follows a <details> that script opens', async () => {
      const host = await mount(SHOW_MORE, TAG);

      getDetails(host).open = true;
      await flush();

      expect(host).toHaveAttribute('open');
    });
  });

  describe('open property', () => {
    it('reads true while the disclosure is open', async () => {
      const host = await mount<ArtuiDisclosureElement>(disclosure(details('Show filters', ' open')), TAG);

      expect(host.open).toBe(true);
    });

    it('opens the disclosure when set to true', async () => {
      const host = await mount<ArtuiDisclosureElement>(SHOW_MORE, TAG);

      host.open = true;
      await flush();

      expect(getDetails(host).open).toBe(true);
    });

    it('keeps a value set before the element was defined', async () => {
      document.body.innerHTML = '<artui-disclosure-early><details><summary>Show filters</summary><p>x</p></details></artui-disclosure-early>';
      const early = document.querySelector('artui-disclosure-early') as HTMLElement & { open: boolean };
      early.open = true;

      customElements.define('artui-disclosure-early', class extends ArtuiDisclosureElement {});
      await flush();

      expect(early.querySelector('details')?.open).toBe(true);
    });
  });

  describe('artui-open-change', () => {
    it('reports an open by the user', async () => {
      const host = await mount(SHOW_MORE, TAG);
      const changes = recordOpenChanges(host);

      await click(getSummary(host));
      await flush();

      expect(changes).toEqual([true]);
    });

    it('reports a close by the user', async () => {
      const host = await mount(disclosure(details('Show filters', ' open')), TAG);
      const changes = recordOpenChanges(host);

      await click(getSummary(host));
      await flush();

      expect(changes).toEqual([false]);
    });

    it('stays silent when the host attribute opens it', async () => {
      const host = await mount(SHOW_MORE, TAG);
      const changes = recordOpenChanges(host);

      await setHostOpen(host, true);
      await flush();

      expect(changes).toEqual([]);
    });

    it('stays silent on upgrade', async () => {
      const changes = recordOpenChanges(document.body);

      await mount(disclosure(details('Show filters', ' open')), TAG);
      await flush();

      expect(changes).toEqual([]);
    });

    it('lets a listener close it again at once', async () => {
      const host = await mount<ArtuiDisclosureElement>(SHOW_MORE, TAG);
      host.addEventListener('artui-open-change', () => {
        host.open = false;
      });

      await click(getSummary(host));
      await flush();

      expect(getDetails(host).open).toBe(false);
    });
  });

  describe('focus', () => {
    it('moves focus to the summary when the content holding it closes', async () => {
      const host = await mount(disclosure(details('Show filters', ' open', '<button type="button">Apply</button>')), TAG);
      (host.querySelector('details > button') as HTMLButtonElement).focus();

      await setHostOpen(host, false);

      expect(document.activeElement).toBe(getSummary(host));
    });

    it('leaves focus outside the disclosure where it is', async () => {
      const host = await mount(`<button type="button" id="outside">Close</button>${disclosure(details('Show filters', ' open'))}`, TAG);
      (document.getElementById('outside') as HTMLButtonElement).focus();

      await setHostOpen(host, false);

      expect(document.activeElement).toBe(document.getElementById('outside'));
    });

    it('moves focus to the heading button when the panel holding it closes', async () => {
      const host = await mount(
        disclosure(
          '<h3><button type="button" commandfor="filters" command="--toggle" aria-expanded="true">Filters</button></h3>' +
            '<div id="filters"><button type="button" id="apply">Apply</button></div>',
        ),
        TAG,
      );
      (document.getElementById('apply') as HTMLButtonElement).focus();

      await setHostOpen(host, false);

      expect(document.activeElement).toBe(getButton(host));
    });
  });

  describe('heading shape', () => {
    it('hides a panel with hidden="until-found" on upgrade', async () => {
      const host = await mount(headingShape(), TAG);

      expect(getPanel(host)).toHaveAttribute('hidden', 'until-found');
    });

    it('marks the button collapsed on upgrade', async () => {
      const host = await mount(headingShape(), TAG);

      expect(getButton(host)).toHaveAttribute('aria-expanded', 'false');
    });

    it('keeps the panel open when the button is marked expanded', async () => {
      const host = await mount(headingShape(' aria-expanded="true"', ' hidden'), TAG);

      expect(getPanel(host)).not.toHaveAttribute('hidden');
    });

    it('opens the panel when the button runs its command', async () => {
      const host = await mount(headingShape(), TAG);

      await click(getButton(host));

      expect(getPanel(host)).not.toHaveAttribute('hidden');
    });

    it('marks the button expanded when it opens the panel', async () => {
      const host = await mount(headingShape(), TAG);

      await click(getButton(host));

      expect(getButton(host)).toHaveAttribute('aria-expanded', 'true');
    });

    it('closes an open panel with hidden="until-found" on the next press', async () => {
      const host = await mount(headingShape(' aria-expanded="true"'), TAG);

      await click(getButton(host));

      expect(getPanel(host)).toHaveAttribute('hidden', 'until-found');
    });

    it('turns a plain hidden written by a framework into hidden="until-found"', async () => {
      const host = await mount(headingShape(), TAG);

      getPanel(host).setAttribute('hidden', '');
      await flush();

      expect(getPanel(host)).toHaveAttribute('hidden', 'until-found');
    });

    it('marks the button expanded when find-in-page reveals the panel', async () => {
      const host = await mount(headingShape(), TAG);

      getPanel(host).dispatchEvent(new Event('beforematch', { bubbles: true }));
      getPanel(host).removeAttribute('hidden');
      await flush();

      expect(getButton(host)).toHaveAttribute('aria-expanded', 'true');
    });

    it('reports an open by find-in-page', async () => {
      const host = await mount(headingShape(), TAG);
      const changes = recordOpenChanges(host);

      getPanel(host).removeAttribute('hidden');
      await flush();
      await flush();

      expect(changes).toEqual([true]);
    });

    it('opens the panel when the host gets open', async () => {
      const host = await mount(headingShape(), TAG);

      await setHostOpen(host, true);

      expect(getPanel(host)).not.toHaveAttribute('hidden');
    });

    it('ignores other commands', async () => {
      const host = await mount(headingShape(), TAG);
      const event = new Event('command');
      Object.assign(event, { command: 'show-modal' });

      getPanel(host).dispatchEvent(event);
      await flush();

      expect(getPanel(host)).toHaveAttribute('hidden', 'until-found');
    });
  });

  describe('development checks on correct markup', () => {
    it('reports nothing for a <details> with a summary', async () => {
      const host = await mount(SHOW_MORE, TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for wording that changes with the state', async () => {
      const host = await mount(disclosure(details(SWAP)), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for the heading shape', async () => {
      const host = await mount(headingShape(), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for a summary with a picture and text', async () => {
      const host = await mount(disclosure(details('<img src="a.png" alt=""> Ana <span aria-hidden="true">›</span>')), TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for nested disclosures with different summaries', async () => {
      await mount(
        disclosure(details('Show filters', '', disclosure(details('Show colours')))),
        TAG,
      );

      expect(document.querySelectorAll(`[${ERROR}]`)).toHaveLength(0);
    });
  });

  describe('development checks on the structure', () => {
    it('reports a host without <details> or heading', async () => {
      const host = await mount(disclosure('<p>Filters</p>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('Put a <details>');
    });

    it('reports two <details> in one host', async () => {
      const host = await mount(disclosure(details('Show filters') + details('Show sizes')), TAG);

      expect(host.getAttribute(ERROR)).toContain('one <details>');
    });

    it('reports content next to the <details>', async () => {
      const host = await mount(disclosure(`<p>Intro</p>${details('Show filters')}`), TAG);

      expect(host.getAttribute(ERROR)).toContain('<p> is not part of the disclosure');
    });

    it('reports a <details> without a summary', async () => {
      const host = await mount(disclosure('<details><p>Content</p></details>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('has no <summary>');
    });

    it('reports a second summary', async () => {
      const host = await mount(disclosure('<details><summary>One</summary><summary>Two</summary></details>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('2 <summary> elements');
    });

    it('reports content before the summary', async () => {
      const host = await mount(disclosure('<details><p>First</p><summary>Show filters</summary></details>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('first child');
    });

    it('cites WCAG 4.1.2 for a missing summary', async () => {
      await mount(disclosure('<details><p>Content</p></details>'), TAG);

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 4.1.2]'));
    });
  });

  describe('development checks on the summary', () => {
    it('reports a heading inside the summary', async () => {
      const host = await mount(disclosure(details('<h3>Filters</h3>')), TAG);

      expect(host.getAttribute(ERROR)).toContain('heading inside <summary>');
    });

    it('cites WCAG 1.3.1 for a heading inside the summary', async () => {
      await mount(disclosure(details('<h3>Filters</h3>')), TAG);

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 1.3.1]'));
    });

    it('reports a link inside the summary', async () => {
      const host = await mount(disclosure(details('Filters <a href="/help">help</a>')), TAG);

      expect(host.getAttribute(ERROR)).toContain('<a> inside <summary>');
    });

    it('reports a button inside the summary', async () => {
      const host = await mount(disclosure(details('Filters <button type="button">Reset</button>')), TAG);

      expect(host.getAttribute(ERROR)).toContain('<button> inside <summary>');
    });

    it('reports an element with tabindex inside the summary', async () => {
      const host = await mount(disclosure(details('Filters <span tabindex="0">i</span>')), TAG);

      expect(host.getAttribute(ERROR)).toContain('<span> inside <summary>');
    });

    it('reports a summary without text', async () => {
      const host = await mount(disclosure(details('<span aria-hidden="true">▸</span>')), TAG);

      expect(host.getAttribute(ERROR)).toContain('no accessible name');
    });

    it('reports a summary with text and aria-label', async () => {
      const host = await mount(disclosure('<details><summary aria-label="Filters">Show more</summary><p>x</p></details>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('both text and aria-label');
    });

    it('reports a summary that only names the action', async () => {
      const host = await mount(disclosure(details('Expand')), TAG);

      expect(host.getAttribute(ERROR)).toContain('reads only "Expand"');
    });

    it('cites WCAG 2.4.6 for a summary that only names the action', async () => {
      await mount(disclosure(details('Expand')), TAG);

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[WCAG 2.4.6]'));
    });

    it('reports wording that names only the state while open', async () => {
      const wording = '<span data-artui-when="closed">Show filters</span><span data-artui-when="open">Close</span>';
      const host = await mount(disclosure(details(wording)), TAG);

      expect(host.getAttribute(ERROR)).toContain('While open the summary reads only "Close"');
    });

    it('reports wording that is empty while open', async () => {
      const wording = '<span data-artui-when="closed">Show more</span><span data-artui-when="open"></span>';
      const host = await mount(disclosure(details(wording)), TAG);

      expect(host.getAttribute(ERROR)).toContain('While open the summary reads nothing');
    });

    it('reports an unknown data-artui-when value', async () => {
      const wording = '<span data-artui-when="expanded">Show less</span> filters';
      const host = await mount(disclosure(details(wording)), TAG);

      expect(host.getAttribute(ERROR)).toContain('data-artui-when="expanded"');
    });
  });

  describe('development checks on nesting', () => {
    it('reports a nested summary that reads the same as the one around it', async () => {
      await mount(disclosure(details('Show more', '', disclosure(details('Show more')))), TAG);
      const inner = document.querySelectorAll<HTMLElement>(TAG)[1] as HTMLElement;

      expect(inner.getAttribute(ERROR)).toContain('reads "Show more", as does');
    });

    it('reports a nested <details> that shares the name of the one around it', async () => {
      await mount(disclosure(details('Show filters', ' name="filters"', disclosure(details('Show colours', ' name="filters"')))), TAG);
      const inner = document.querySelectorAll<HTMLElement>(TAG)[1] as HTMLElement;

      expect(inner.getAttribute(ERROR)).toContain('shares name="filters"');
    });
  });

  describe('development checks on the heading shape', () => {
    it('reports a heading without a button', async () => {
      const host = await mount(disclosure('<h3>Filters</h3><div id="filters">x</div>'), TAG);

      expect(host.getAttribute(ERROR)).toContain('has no <button>');
    });

    it('reports a button without type="button"', async () => {
      const host = await mount(
        disclosure('<h3><button commandfor="filters" command="--toggle">Filters</button></h3><div id="filters">x</div>'),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('type="button"');
    });

    it('reports a heading without a panel after it', async () => {
      const host = await mount(
        disclosure('<h3><button type="button" commandfor="filters" command="--toggle">Filters</button></h3>'),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('no panel');
    });

    it('reports a commandfor that misses the panel', async () => {
      const host = await mount(
        disclosure('<h3><button type="button" commandfor="other" command="--toggle">Filters</button></h3><div id="filters">x</div>'),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('Set it to "filters"');
    });

    it('reports a button without the --toggle command', async () => {
      const host = await mount(
        disclosure('<h3><button type="button" commandfor="filters">Filters</button></h3><div id="filters">x</div>'),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('command="--toggle"');
    });

    it('reports a panel without an id', async () => {
      const host = await mount(
        disclosure('<h3><button type="button" commandfor="filters" command="--toggle">Filters</button></h3><div>x</div>'),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('panel has no id');
    });

    it('reports a link inside the button', async () => {
      const host = await mount(
        disclosure(
          '<h3><button type="button" commandfor="filters" command="--toggle">Filters <a href="/help">help</a></button></h3><div id="filters">x</div>',
        ),
        TAG,
      );

      expect(host.getAttribute(ERROR)).toContain('<a> inside the <button>');
    });
  });
});
