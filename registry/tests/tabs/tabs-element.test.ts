import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { flush, mount } from '../helpers';
import { installPlatformShims } from '../platform-shims';

import '../../components/tabs/tabs-element';

import type { TabsChangeDetail } from '../../components/tabs/tabs-element';

const ERROR = 'data-artui-error';
const TAG = 'artui-tabs';

function tab(value: string, attributes = '', text = `Tab ${value}`): string {
  return `<button type="button" role="tab" value="${value}"${attributes}>${text}</button>`;
}

function panel(value: string, attributes = '', content = `Panel ${value}`): string {
  return `<div role="tabpanel" data-value="${value}"${attributes}>${content}</div>`;
}

function tabs(tabList: string, panels: string, attributes = '', listAttributes = ' aria-label="Settings"'): string {
  return `<artui-tabs${attributes}><div role="tablist"${listAttributes}>${tabList}</div>${panels}</artui-tabs>`;
}

const THREE = tabs(tab('a') + tab('b') + tab('c'), panel('a') + panel('b') + panel('c'));
const SELECTED = ' aria-selected="true"';
const DISABLED = ' aria-disabled="true"';

function getList(host: HTMLElement): HTMLElement {
  return host.querySelector(':scope > [role="tablist"]') as HTMLElement;
}

function getTabs(host: HTMLElement): HTMLButtonElement[] {
  return Array.from(getList(host).querySelectorAll<HTMLButtonElement>(':scope > *'));
}

function getTab(host: HTMLElement, index: number): HTMLButtonElement {
  return getTabs(host)[index] as HTMLButtonElement;
}

function getPanels(host: HTMLElement): HTMLElement[] {
  return Array.from(host.querySelectorAll<HTMLElement>(':scope > [data-value]'));
}

function getPanel(host: HTMLElement, index: number): HTMLElement {
  return getPanels(host)[index] as HTMLElement;
}

function getSelectedStates(host: HTMLElement): string[] {
  return getTabs(host).map((element) => element.getAttribute('aria-selected') ?? 'none');
}

function getShownStates(host: HTMLElement): boolean[] {
  return getPanels(host).map((element) => !element.hasAttribute('hidden'));
}

async function pressKey(element: HTMLElement, key: string): Promise<void> {
  const user = userEvent.setup();
  element.focus();
  await user.keyboard(key);
  await flush();
}

// jsdom has no layout: give the list a 100px-wide box with the tab at index
// `index` past its end, and a scrollLeft that keeps what is written to it.
function placeOutsideList(host: HTMLElement, index: number, x = 150): HTMLElement {
  const list = getList(host);
  list.getBoundingClientRect = () => DOMRect.fromRect({ x: 0, y: 0, width: 100, height: 44 });
  getTab(host, index).getBoundingClientRect = () => DOMRect.fromRect({ x, y: 0, width: 50, height: 44 });
  Object.defineProperty(list, 'scrollLeft', { value: 0, writable: true });
  return list;
}

async function click(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

// What the browser does when find-in-page or a fragment matches text in a
// hidden="until-found" element: beforematch first, then it removes hidden.
async function revealByFindInPage(element: HTMLElement): Promise<void> {
  element.dispatchEvent(new Event('beforematch', { bubbles: true }));
  element.removeAttribute('hidden');
  await flush();
}

function recordChanges(target: EventTarget): string[] {
  const values: string[] = [];
  target.addEventListener('artui-change', (event) => {
    values.push((event as CustomEvent<TabsChangeDetail>).detail.value);
  });
  return values;
}

describe('<artui-tabs>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installPlatformShims();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    document.body.innerHTML = '';
  });

  describe('initial selection', () => {
    it('selects the first tab when nothing is marked selected', async () => {
      const host = await mount(THREE, TAG);

      expect(getSelectedStates(host)).toEqual(['true', 'false', 'false']);
    });

    it('keeps the tab the markup marks aria-selected="true"', async () => {
      const host = await mount(tabs(tab('a') + tab('b', SELECTED), panel('a') + panel('b')), TAG);

      expect(getSelectedStates(host)).toEqual(['false', 'true']);
    });

    it('lets the host value decide over the markup', async () => {
      const host = await mount(tabs(tab('a', SELECTED) + tab('b'), panel('a') + panel('b'), ' value="b"'), TAG);

      expect(getSelectedStates(host)).toEqual(['false', 'true']);
    });

    it('skips a disabled first tab when nothing is marked selected', async () => {
      const host = await mount(tabs(tab('a', DISABLED) + tab('b'), panel('a') + panel('b')), TAG);

      expect(getSelectedStates(host)).toEqual(['false', 'true']);
    });

    it('shows only the panel of the selected tab', async () => {
      const host = await mount(THREE, TAG);

      expect(getShownStates(host)).toEqual([true, false, false]);
    });

    it('hides an unselected panel with hidden="until-found", so find-in-page still reaches it', async () => {
      const host = await mount(THREE, TAG);

      expect(getPanel(host, 1)).toHaveAttribute('hidden', 'until-found');
    });

    it('hides the panel of a disabled tab with plain hidden, out of find-in-page', async () => {
      const host = await mount(tabs(tab('a') + tab('b', DISABLED), panel('a') + panel('b')), TAG);

      expect(getPanel(host, 1)).toHaveAttribute('hidden', '');
    });

    it('shows the selected panel that the markup wrote hidden', async () => {
      const host = await mount(tabs(tab('a', SELECTED) + tab('b'), panel('a', ' hidden') + panel('b')), TAG);

      expect(getShownStates(host)).toEqual([true, false]);
    });

    it('fires no change event for the initial selection', async () => {
      document.body.innerHTML = THREE;
      const values = recordChanges(document.body);
      await flush();

      expect(values).toEqual([]);
    });
  });

  describe('roles and relations', () => {
    const BARE = '<artui-tabs><div aria-label="Settings"><button value="a">A</button><button value="b">B</button></div><div data-value="a">Panel a</div><div data-value="b">Panel b</div></artui-tabs>';

    it('gives the tab list role="tablist" when the markup left it out', async () => {
      const host = await mount(BARE, TAG);

      expect(host.firstElementChild).toHaveAttribute('role', 'tablist');
    });

    it('gives each tab role="tab" when the markup left it out', async () => {
      const host = await mount(BARE, TAG);

      expect(host.querySelector('button')).toHaveAttribute('role', 'tab');
    });

    it('gives each panel role="tabpanel" when the markup left it out', async () => {
      const host = await mount(BARE, TAG);

      expect(host.querySelector('[data-value]')).toHaveAttribute('role', 'tabpanel');
    });

    it('keeps a role the markup wrote, and reports it instead', async () => {
      const host = await mount(tabs('<button type="button" role="link" value="a">Tab a</button>', panel('a')), TAG);

      expect(getTab(host, 0)).toHaveAttribute('role', 'link');
    });

    // Each element would rewrite the other's roles, forever.
    it('settles when another tabs element is put where the tab list belongs', async () => {
      const inner = tabs(tab('x'), panel('x'), '', ' aria-label="Inner"');
      const host = await mount(`<artui-tabs>${inner}</artui-tabs>`, TAG);

      expect(host).toHaveAttribute(ERROR);
    });

    it('gives a tab without a type type="button", so it cannot submit a form', async () => {
      const host = await mount(BARE, TAG);

      expect(host.querySelector('button')).toHaveAttribute('type', 'button');
    });

    it('adds no aria-controls to a tab', async () => {
      const host = await mount(THREE, TAG);

      expect(getTab(host, 1)).not.toHaveAttribute('aria-controls');
    });

    it('keeps an aria-controls the markup wrote', async () => {
      const host = await mount(tabs(tab('a', ' aria-controls="elsewhere"'), panel('a')), TAG);

      expect(getTab(host, 0)).toHaveAttribute('aria-controls', 'elsewhere');
    });

    it('adds no id to a panel', async () => {
      const host = await mount(THREE, TAG);

      expect(getPanel(host, 1)).not.toHaveAttribute('id');
    });

    it('names each panel after its own tab', async () => {
      const host = await mount(THREE, TAG);

      expect(document.getElementById(getPanel(host, 2).getAttribute('aria-labelledby') ?? '')).toBe(getTab(host, 2));
    });

    it('pairs tabs and panels by value, not by order', async () => {
      const host = await mount(tabs(tab('a') + tab('b'), panel('b') + panel('a')), TAG);

      expect(getPanel(host, 1).getAttribute('aria-labelledby')).toBe(getTab(host, 0).id);
    });

    it('keeps an id the markup gave a tab', async () => {
      const host = await mount(tabs(tab('a', ' id="tab-a"'), panel('a')), TAG);

      expect(getPanel(host, 0)).toHaveAttribute('aria-labelledby', 'tab-a');
    });

    it('marks a horizontal tab list aria-orientation="horizontal"', async () => {
      const host = await mount(THREE, TAG);

      expect(getList(host)).toHaveAttribute('aria-orientation', 'horizontal');
    });

    it('marks a vertical tab list aria-orientation="vertical"', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), ' orientation="vertical"'), TAG);

      expect(getList(host)).toHaveAttribute('aria-orientation', 'vertical');
    });
  });

  describe('tab stops', () => {
    it('puts only the selected tab in the Tab order', async () => {
      const host = await mount(tabs(tab('a') + tab('b', SELECTED) + tab('c'), panel('a') + panel('b') + panel('c')), TAG);

      expect(getTabs(host).map((element) => element.tabIndex)).toEqual([-1, 0, -1]);
    });

    it('gives the selected panel tabindex="0" when nothing in it can take focus', async () => {
      const host = await mount(THREE, TAG);

      expect(getPanel(host, 0)).toHaveAttribute('tabindex', '0');
    });

    it('leaves tabindex off a selected panel that holds a focusable element', async () => {
      const host = await mount(tabs(tab('a'), panel('a', '', '<a href="/help">Help</a>')), TAG);

      expect(getPanel(host, 0)).not.toHaveAttribute('tabindex');
    });

    it('leaves tabindex off a hidden panel', async () => {
      const host = await mount(THREE, TAG);

      expect(getPanel(host, 1)).not.toHaveAttribute('tabindex');
    });

    it('takes the tabindex off a panel once a focusable element is added to it', async () => {
      const host = await mount(THREE, TAG);

      getPanel(host, 0).insertAdjacentHTML('beforeend', '<button type="button">Save</button>');
      await flush();

      expect(getPanel(host, 0)).not.toHaveAttribute('tabindex');
    });

    it('keeps a tabindex the markup wrote on a panel', async () => {
      const host = await mount(tabs(tab('a'), panel('a', ' tabindex="-1"')), TAG);

      expect(getPanel(host, 0)).toHaveAttribute('tabindex', '-1');
    });

    it('Tab from before the tab list lands on the selected tab', async () => {
      const user = userEvent.setup();
      const host = await mount(
        `<button type="button" id="before">Before</button>${tabs(tab('a') + tab('b', SELECTED), panel('a') + panel('b'))}`,
        TAG,
      );
      (document.getElementById('before') as HTMLElement).focus();

      await user.tab();

      expect(document.activeElement).toBe(getTab(host, 1));
    });
  });

  describe('selecting with the pointer', () => {
    it('selects a tab on click', async () => {
      const host = await mount(THREE, TAG);

      await click(getTab(host, 2));

      expect(getSelectedStates(host)).toEqual(['false', 'false', 'true']);
    });

    it('shows the clicked tab panel and hides the others', async () => {
      const host = await mount(THREE, TAG);

      await click(getTab(host, 2));

      expect(getShownStates(host)).toEqual([false, false, true]);
    });

    it('moves the Tab stop to the clicked tab', async () => {
      const host = await mount(THREE, TAG);

      await click(getTab(host, 2));

      expect(getTab(host, 2).tabIndex).toBe(0);
    });

    it('fires artui-change with the value of the clicked tab', async () => {
      const host = await mount(THREE, TAG);
      const values = recordChanges(host);

      await click(getTab(host, 1));

      expect(values).toEqual(['b']);
    });

    it('fires no change event for a click on the selected tab', async () => {
      const host = await mount(THREE, TAG);
      const values = recordChanges(host);

      await click(getTab(host, 0));

      expect(values).toEqual([]);
    });

    it('does not select a tab with aria-disabled="true"', async () => {
      const host = await mount(tabs(tab('a') + tab('b', DISABLED), panel('a') + panel('b')), TAG);

      await click(getTab(host, 1));

      expect(getSelectedStates(host)).toEqual(['true', 'false']);
    });

    it('selects a tab when the click lands on an element inside it', async () => {
      const host = await mount(tabs(tab('a') + tab('b', '', 'Likes <span>3</span>'), panel('a') + panel('b')), TAG);

      await click(getTab(host, 1).querySelector('span') as HTMLElement);

      expect(getSelectedStates(host)).toEqual(['false', 'true']);
    });
  });

  describe('keyboard, automatic activation', () => {
    it('ArrowRight moves focus to the next tab', async () => {
      const host = await mount(THREE, TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(document.activeElement).toBe(getTab(host, 1));
    });

    it('ArrowRight selects the tab it moves to', async () => {
      const host = await mount(THREE, TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(getSelectedStates(host)).toEqual(['false', 'true', 'false']);
    });

    it('ArrowRight on the last tab wraps to the first', async () => {
      const host = await mount(tabs(tab('a') + tab('b') + tab('c', SELECTED), panel('a') + panel('b') + panel('c')), TAG);

      await pressKey(getTab(host, 2), '{ArrowRight}');

      expect(document.activeElement).toBe(getTab(host, 0));
    });

    it('ArrowLeft on the first tab wraps to the last', async () => {
      const host = await mount(THREE, TAG);

      await pressKey(getTab(host, 0), '{ArrowLeft}');

      expect(document.activeElement).toBe(getTab(host, 2));
    });

    it('End moves focus to the last tab', async () => {
      const host = await mount(THREE, TAG);

      await pressKey(getTab(host, 0), '{End}');

      expect(document.activeElement).toBe(getTab(host, 2));
    });

    it('Home moves focus to the first tab', async () => {
      const host = await mount(tabs(tab('a') + tab('b') + tab('c', SELECTED), panel('a') + panel('b') + panel('c')), TAG);

      await pressKey(getTab(host, 2), '{Home}');

      expect(document.activeElement).toBe(getTab(host, 0));
    });

    it('fires artui-change for the tab an arrow key selects', async () => {
      const host = await mount(THREE, TAG);
      const values = recordChanges(host);

      await pressKey(getTab(host, 0), '{End}');

      expect(values).toEqual(['c']);
    });

    it('ArrowDown does nothing in a horizontal tab list', async () => {
      const host = await mount(THREE, TAG);

      await pressKey(getTab(host, 0), '{ArrowDown}');

      expect(document.activeElement).toBe(getTab(host, 0));
    });

    it('a letter key does not move focus', async () => {
      const host = await mount(THREE, TAG);

      await pressKey(getTab(host, 0), 'T');

      expect(getSelectedStates(host)).toEqual(['true', 'false', 'false']);
    });

    it('cancels the arrow key, so the page does not scroll', async () => {
      const host = await mount(THREE, TAG);
      const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });

      getTab(host, 0).dispatchEvent(event);

      expect(event.defaultPrevented).toBe(true);
    });

    it('moves focus onto a disabled tab, so keyboard users find it', async () => {
      const host = await mount(tabs(tab('a') + tab('b', DISABLED) + tab('c'), panel('a') + panel('b') + panel('c')), TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(document.activeElement).toBe(getTab(host, 1));
    });

    it('does not select a disabled tab that an arrow key focuses', async () => {
      const host = await mount(tabs(tab('a') + tab('b', DISABLED) + tab('c'), panel('a') + panel('b') + panel('c')), TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(getSelectedStates(host)).toEqual(['true', 'false', 'false']);
    });

    it('skips a tab with the native disabled attribute, which cannot take focus', async () => {
      const host = await mount(tabs(tab('a') + tab('b', ' disabled') + tab('c'), panel('a') + panel('b') + panel('c')), TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(document.activeElement).toBe(getTab(host, 2));
    });
  });

  describe('keyboard, other layouts', () => {
    it('ArrowDown moves to the next tab in a vertical tab list', async () => {
      const host = await mount(tabs(tab('a') + tab('b'), panel('a') + panel('b'), ' orientation="vertical"'), TAG);

      await pressKey(getTab(host, 0), '{ArrowDown}');

      expect(document.activeElement).toBe(getTab(host, 1));
    });

    it('ArrowRight does nothing in a vertical tab list', async () => {
      const host = await mount(tabs(tab('a') + tab('b'), panel('a') + panel('b'), ' orientation="vertical"'), TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(document.activeElement).toBe(getTab(host, 0));
    });

    it('ArrowLeft moves to the next tab in a right-to-left tab list', async () => {
      const host = await mount(tabs(tab('a') + tab('b') + tab('c'), panel('a') + panel('b') + panel('c'), ' dir="rtl"'), TAG);

      await pressKey(getTab(host, 0), '{ArrowLeft}');

      expect(document.activeElement).toBe(getTab(host, 1));
    });

    it('Home still moves to the first tab in a right-to-left tab list', async () => {
      const host = await mount(
        tabs(tab('a') + tab('b') + tab('c', SELECTED), panel('a') + panel('b') + panel('c'), ' dir="rtl"'),
        TAG,
      );

      await pressKey(getTab(host, 2), '{Home}');

      expect(document.activeElement).toBe(getTab(host, 0));
    });
  });

  describe('keyboard, manual activation', () => {
    const MANUAL = tabs(tab('a') + tab('b') + tab('c'), panel('a') + panel('b') + panel('c'), ' activation="manual"');

    it('ArrowRight moves focus without selecting', async () => {
      const host = await mount(MANUAL, TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(getSelectedStates(host)).toEqual(['true', 'false', 'false']);
    });

    it('keeps the Tab stop on the selected tab while focus moves', async () => {
      const host = await mount(MANUAL, TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}');

      expect(getTabs(host).map((element) => element.tabIndex)).toEqual([0, -1, -1]);
    });

    it('Enter selects the focused tab', async () => {
      const host = await mount(MANUAL, TAG);

      await pressKey(getTab(host, 0), '{ArrowRight}{Enter}');

      expect(getSelectedStates(host)).toEqual(['false', 'true', 'false']);
    });

    it('Space selects the focused tab', async () => {
      const host = await mount(MANUAL, TAG);

      await pressKey(getTab(host, 0), '{ArrowRight} ');

      expect(getSelectedStates(host)).toEqual(['false', 'true', 'false']);
    });

    it('scrolls a focused tab outside an overflowing list into view', async () => {
      const host = await mount(MANUAL, TAG);
      const list = placeOutsideList(host, 2);

      await pressKey(getTab(host, 1), '{ArrowRight}');

      expect(list.scrollLeft).toBe(100);
    });

    it('scrolls a whole pixel past a tab that ends part way through one', async () => {
      const host = await mount(MANUAL, TAG);
      const list = placeOutsideList(host, 2, 150.4);

      await pressKey(getTab(host, 1), '{ArrowRight}');

      expect(list.scrollLeft).toBe(101);
    });
  });

  describe('keyboard, disabled tab in an overflowing list', () => {
    it('scrolls the focused disabled tab into view', async () => {
      const host = await mount(tabs(tab('a') + tab('b') + tab('c', DISABLED), panel('a') + panel('b') + panel('c')), TAG);
      const list = placeOutsideList(host, 2);

      await pressKey(getTab(host, 1), '{ArrowRight}');

      expect(list.scrollLeft).toBe(100);
    });
  });

  describe('host value', () => {
    it('selects the tab a changed value names', async () => {
      const host = await mount(THREE, TAG);

      host.setAttribute('value', 'c');
      await flush();

      expect(getSelectedStates(host)).toEqual(['false', 'false', 'true']);
    });

    it('fires no change event when the page changes value', async () => {
      const host = await mount(THREE, TAG);
      const values = recordChanges(host);

      host.setAttribute('value', 'c');
      await flush();

      expect(values).toEqual([]);
    });

    it('keeps the tab the user picked while the page has not answered with a new value', async () => {
      const host = await mount(tabs(tab('a') + tab('b'), panel('a') + panel('b'), ' value="a"'), TAG);

      await click(getTab(host, 1));

      expect(getSelectedStates(host)).toEqual(['false', 'true']);
    });

    it('does not move focus when the page changes value', async () => {
      const host = await mount(THREE, TAG);
      getTab(host, 0).focus();

      host.setAttribute('value', 'c');
      await flush();

      expect(document.activeElement).toBe(getTab(host, 0));
    });
  });

  describe('find-in-page', () => {
    it('selects the tab whose panel find-in-page reveals', async () => {
      const host = await mount(THREE, TAG);

      await revealByFindInPage(getPanel(host, 2));

      expect(getSelectedStates(host)).toEqual(['false', 'false', 'true']);
    });

    it('hides the panel that was shown when find-in-page reveals another', async () => {
      const host = await mount(THREE, TAG);

      await revealByFindInPage(getPanel(host, 2));

      expect(getShownStates(host)).toEqual([false, false, true]);
    });

    it('fires artui-change for the tab find-in-page selects', async () => {
      const host = await mount(THREE, TAG);
      const values = recordChanges(host);

      await revealByFindInPage(getPanel(host, 1));

      expect(values).toEqual(['b']);
    });

    it('ignores beforematch from a panel of a nested tabs element', async () => {
      const inner = tabs(tab('x') + tab('y'), panel('x') + panel('y'), '', ' aria-label="Inner"');
      const host = await mount(tabs(tab('a') + tab('b'), panel('a', '', inner) + panel('b')), TAG);
      const innerPanel = host.querySelectorAll<HTMLElement>('[data-value="y"]')[0] as HTMLElement;

      await revealByFindInPage(innerPanel);

      expect(getSelectedStates(host)).toEqual(['true', 'false']);
    });
  });

  describe('changing content', () => {
    it('sets up a tab and panel added after the upgrade', async () => {
      const host = await mount(THREE, TAG);

      getList(host).insertAdjacentHTML('beforeend', tab('d'));
      host.insertAdjacentHTML('beforeend', panel('d'));
      await flush();

      expect(getPanel(host, 3)).toHaveAttribute('hidden', 'until-found');
    });

    it('selects the first tab when the selected tab is removed', async () => {
      const host = await mount(tabs(tab('a') + tab('b') + tab('c', SELECTED), panel('a') + panel('b') + panel('c')), TAG);

      getTab(host, 2).remove();
      await flush();

      expect(getSelectedStates(host)).toEqual(['true', 'false']);
    });

    it('removes its listeners on disconnect', async () => {
      const host = await mount(THREE, TAG);
      const first = getTab(host, 0);
      host.remove();
      document.body.append(host);
      host.remove();

      first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      await flush();

      expect(first).toHaveAttribute('aria-selected', 'true');
    });
  });

  describe('misuse reports', () => {
    it('marks correct markup with no error', async () => {
      const host = await mount(THREE, TAG);

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('logs nothing for correct markup', async () => {
      await mount(THREE, TAG);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('reports a tab list without a name', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), '', ''), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The tab list has no accessible name. Add aria-label or aria-labelledby.',
      );
    });

    it('cites WCAG 4.1.2 for a tab list without a name', async () => {
      await mount(tabs(tab('a'), panel('a'), '', ''), TAG);

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-tabs> [WCAG 4.1.2]: The tab list has no accessible name. Add aria-label or aria-labelledby.',
      );
    });

    it('reports an aria-labelledby on the tab list that points nowhere', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), '', ' aria-labelledby="missing"'), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The tab list has aria-labelledby="missing", but no element has that id. Use the id of the element that holds its name.',
      );
    });

    it('reports an empty element', async () => {
      const host = await mount('<artui-tabs></artui-tabs>', TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'It has no tab list. Put a <div role="tablist" aria-label="…"> first, holding a <button type="button" role="tab" value="…"> per tab, then one <div role="tabpanel" data-value="…"> per tab.',
      );
    });

    it('reports a tab list without tabs', async () => {
      const host = await mount(tabs('', panel('a')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The tab list has no tabs. Put a <button type="button" role="tab" value="…"> in it for each panel.',
      );
    });

    it('reports a link used as a tab', async () => {
      const host = await mount(tabs('<a href="/profile" value="a">Profile</a>', panel('a')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'The tab list holds a link to "/profile". A link that opens another page is navigation, not a tab: use <artui-nav> and mark the current page with aria-current="page".',
      );
    });

    it('reports a tab that is not a button', async () => {
      const host = await mount(tabs('<div role="tab" value="a">A</div>', panel('a')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'Tab "a" is a <div>. Use a <button type="button">, which Enter and Space activate.',
      );
    });

    it('reports a tab with another role', async () => {
      const host = await mount(tabs('<button type="button" role="link" value="a">Tab a</button>', panel('a')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Tab "a" has role="link". Remove it: the element gives each tab role="tab".');
    });

    it('reports a panel with another role', async () => {
      const host = await mount(tabs(tab('a'), '<div role="region" data-value="a">Panel a</div>'), TAG);

      expect(host).toHaveAttribute(ERROR, 'Panel "a" has role="region". Remove it: the element gives each panel role="tabpanel".');
    });

    it('reports a control inside a tab', async () => {
      const host = await mount(tabs(tab('a', '', 'Inbox <input type="checkbox" aria-label="Pin">'), panel('a')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'Tab "a" contains a control, <input>. A tab is one control: move the <input> out of the tab list, for example into the panel.',
      );
    });

    it('reports a tab without a name', async () => {
      const host = await mount(tabs(tab('a', '', ''), panel('a')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Tab "a" has no accessible name. Add text, aria-label or aria-labelledby.');
    });

    it('reports a tab without a value', async () => {
      const host = await mount(tabs('<button type="button">A</button>', panel('a')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Tab 1 has no value. Give each tab a value that matches the data-value of its panel.');
    });

    it('reports two tabs with the same value', async () => {
      const host = await mount(tabs(tab('a') + tab('a', '', 'Again'), panel('a')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Two tabs have value="a". Give each tab its own value.');
    });

    it('reports a tab without a panel', async () => {
      const host = await mount(tabs(tab('a') + tab('b'), panel('a')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Tab "b" has no panel. Add <div role="tabpanel" data-value="b"> after the tab list.');
    });

    it('cites WCAG 1.3.1 for a tab without a panel', async () => {
      await mount(tabs(tab('a') + tab('b'), panel('a')), TAG);

      expect(errorSpy).toHaveBeenCalledWith(
        '[artui] <artui-tabs> [WCAG 1.3.1]: Tab "b" has no panel. Add <div role="tabpanel" data-value="b"> after the tab list.',
      );
    });

    it('reports a panel without a tab', async () => {
      const host = await mount(tabs(tab('a'), panel('a') + panel('b')), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'Panel "b" has no tab. Add <button type="button" role="tab" value="b"> to the tab list, or remove the panel.',
      );
    });

    it('reports a panel without a data-value', async () => {
      const host = await mount(tabs(tab('a'), panel('a') + '<div>Stray</div>'), TAG);

      expect(host).toHaveAttribute(
        ERROR,
        'Panel 2 has no data-value. Give each panel the data-value of its tab, or move this element out of <artui-tabs>.',
      );
    });

    it('reports two panels with the same data-value', async () => {
      const host = await mount(tabs(tab('a'), panel('a') + panel('a')), TAG);

      expect(host).toHaveAttribute(ERROR, 'Two panels have data-value="a". Give each panel the value of its own tab.');
    });

    it('reports a host value that names no tab', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), ' value="z"'), TAG);

      expect(host).toHaveAttribute(ERROR, 'value="z" names no tab. Set it to the value of one of the tabs.');
    });

    it('reports an unknown orientation', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), ' orientation="diagonal"'), TAG);

      expect(host).toHaveAttribute(ERROR, 'orientation="diagonal" is not supported. Use "horizontal" or "vertical".');
    });

    it('reports an unknown activation', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), ' activation="hover"'), TAG);

      expect(host).toHaveAttribute(ERROR, 'activation="hover" is not supported. Use "automatic" or "manual".');
    });

    it('clears the error once the markup is fixed', async () => {
      const host = await mount(tabs(tab('a'), panel('a'), '', ''), TAG);

      getList(host).setAttribute('aria-label', 'Settings');
      await flush();

      expect(host).not.toHaveAttribute(ERROR);
    });
  });
});
