import { getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { ensureId, setAttribute } from '../../lib/dom';
import { getNavigationTarget } from '../../lib/roving-focus';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './tabs.css';

import type { Problem } from '../../lib/dev-report';

export const TABS_ORIENTATIONS = ['horizontal', 'vertical'] as const;

export type TabsOrientation = (typeof TABS_ORIENTATIONS)[number];

export const TABS_ACTIVATIONS = ['automatic', 'manual'] as const;

export type TabsActivation = (typeof TABS_ACTIVATIONS)[number];

/** `detail` of the `artui-change` event: the value of the tab the user selected. */
export interface TabsChangeDetail {
  value: string;
}

/** The parts of one tabs element: its own tab list, tabs and panels, never a nested element's. */
interface TabsParts {
  list: HTMLElement | null;
  tabs: HTMLElement[];
  panels: HTMLElement[];
}

const NAVIGATION_KEYS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'];
const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), summary, iframe, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]:not([tabindex="-1"])';
const INTERACTIVE = `${FOCUSABLE}, button, input, select, textarea`;

/**
 * `<artui-tabs>` around a tab list and one panel per tab:
 *
 * ```html
 * <artui-tabs>
 *   <div role="tablist" aria-label="Account">
 *     <button type="button" role="tab" value="profile" aria-selected="true">Profile</button>
 *     <button type="button" role="tab" value="security">Security</button>
 *   </div>
 *   <div role="tabpanel" data-value="profile">…</div>
 *   <div role="tabpanel" data-value="security" hidden>…</div>
 * </artui-tabs>
 * ```
 *
 * Tabs and panels pair by value. The element adds the roles, tab ids,
 * `aria-labelledby` and `type="button"` the markup left out, keeps `aria-selected` and a roving tabindex on the tabs, and hides
 * every other panel with `hidden="until-found"`, so find-in-page reaches
 * them and selects their tab. Arrow keys follow `orientation` and the
 * writing direction; Home and End go to the ends. With
 * `activation="manual"` arrow keys only move focus and Enter or Space
 * selects. A tab with `aria-disabled="true"` takes focus but is never
 * selected.
 *
 * Which tab starts selected: the one `value` names, else the one marked
 * `aria-selected="true"`, else the first enabled tab. After that only the
 * user or a changed `value` moves it. The element fires `artui-change`
 * when the user selects a tab.
 */
export class ArtuiTabsElement extends ArtuiElement {
  #selected: string | null = null;
  #appliedValue: string | null = null;
  #isInitialized = false;
  #scrolledTo: string | null = null;
  /** Panel tabindex values this element wrote, so a tabindex the page set is never overwritten. */
  #writtenTabIndex = new WeakMap<HTMLElement, string | null>();

  protected sync(): void {
    const parts = getParts(this);
    this.#resolveSelected(parts.tabs);
    const selected = parts.tabs.find((tab) => getTabValue(tab) === this.#selected) ?? null;

    if (parts.list) {
      addRole(parts.list, 'tablist');
      setAttribute(parts.list, 'aria-orientation', this.#getOrientation());
    }
    for (const tab of parts.tabs) {
      syncTab(tab, tab === selected);
    }
    for (const panel of parts.panels) {
      this.#syncPanel(panel, getTabOf(parts.tabs, panel), selected);
    }

    if (parts.list && selected && this.#selected !== this.#scrolledTo) {
      this.#scrolledTo = this.#selected;
      scrollIntoList(parts.list, selected);
    }
  }

  protected override validate(): Problem | null {
    const parts = getParts(this);
    return (
      this.#getHostProblem() ??
      getListProblem(parts) ??
      getTabsProblem(parts) ??
      getPanelsProblem(parts) ??
      this.#getValueProblem(parts.tabs)
    );
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
    this.addEventListener('beforematch', (event) => this.#handleBeforeMatch(event), { signal });
  }

  #getOrientation(): TabsOrientation {
    return this.getAttribute('orientation') === 'vertical' ? 'vertical' : 'horizontal';
  }

  #getActivation(): TabsActivation {
    return this.getAttribute('activation') === 'manual' ? 'manual' : 'automatic';
  }

  // `value` is applied only when the attribute changes, so a tab the user
  // picked is not undone before the page answers with a new value. The
  // markup's aria-selected counts only once: a tab a framework renders
  // again later may carry a stale one.
  #resolveSelected(tabs: HTMLElement[]): void {
    const value = this.getAttribute('value');
    if (value !== this.#appliedValue) {
      this.#appliedValue = value;
      if (value !== null) this.#selected = value;
    }
    if (tabs.some((tab) => getTabValue(tab) === this.#selected)) return;

    const marked = this.#isInitialized ? undefined : tabs.find((tab) => tab.getAttribute('aria-selected') === 'true');
    const fallback = marked ?? tabs.find((tab) => !isDisabled(tab)) ?? tabs[0];
    if (fallback) {
      this.#selected = getTabValue(fallback);
      this.#isInitialized = true;
    }
  }

  #syncPanel(panel: HTMLElement, tab: HTMLElement | null, selected: HTMLElement | null): void {
    addRole(panel, 'tabpanel');
    if (tab) setAttribute(panel, 'aria-labelledby', ensureId(tab, 'artui-tab'));

    const isShown = tab !== null && tab === selected;
    // A disabled tab cannot be selected, so find-in-page must not reveal its
    // panel either: plain `hidden` keeps it out. Browsers without
    // `until-found` treat it as plain `hidden`.
    const closedValue = tab && isDisabled(tab) ? '' : 'until-found';
    setAttribute(panel, 'hidden', isShown ? null : closedValue);

    // A panel with nothing focusable is a Tab stop itself, so keyboard users
    // reach its text right after the tab list.
    const current = panel.getAttribute('tabindex');
    if (current !== null && current !== this.#writtenTabIndex.get(panel)) return;
    const tabIndex = isShown && panel.querySelector(FOCUSABLE) === null ? '0' : null;
    setAttribute(panel, 'tabindex', tabIndex);
    this.#writtenTabIndex.set(panel, tabIndex);
  }

  #handleClick(event: Event): void {
    const tab = getParts(this).tabs.find((candidate) => candidate.contains(event.target as Node));
    if (tab && !isDisabled(tab)) this.#selectByUser(tab);
  }

  #handleKeyDown(event: KeyboardEvent): void {
    if (!NAVIGATION_KEYS.includes(event.key) || event.altKey || event.ctrlKey || event.metaKey) return;
    const { list, tabs } = getParts(this);
    const current = tabs.find((tab) => tab === event.target);
    if (!list || !current) return;

    const orientation = this.#getOrientation();
    const key = orientation === 'horizontal' && list.matches(':dir(rtl)') ? getMirroredKey(event.key) : event.key;
    // A natively disabled button cannot take focus, so arrows pass over it.
    const focusable = tabs.filter((tab) => !(tab as HTMLButtonElement).disabled);
    const target = getNavigationTarget(focusable, current, new KeyboardEvent('keydown', { key }), { orientation });
    if (!target) return;

    event.preventDefault();
    target.focus();
    // focus() leaves a tab that is partly in view where it is. A tab that
    // gets selected is scrolled to on sync; one that only takes focus (manual
    // activation, or a disabled tab) is scrolled to here.
    scrollIntoList(list, target);
    if (this.#getActivation() === 'automatic' && !isDisabled(target)) this.#selectByUser(target);
  }

  // Find-in-page and fragment links reveal a hidden panel themselves; the
  // element selects its tab. The browser removes `hidden` right after this.
  #handleBeforeMatch(event: Event): void {
    const { tabs, panels } = getParts(this);
    const panel = panels.find((candidate) => candidate === event.target);
    const tab = panel ? getTabOf(tabs, panel) : null;
    if (tab) this.#selectByUser(tab);
  }

  #selectByUser(tab: HTMLElement): void {
    const value = getTabValue(tab);
    if (value === this.#selected) return;
    this.#selected = value;
    this.update();
    this.emit<TabsChangeDetail>('artui-change', { value });
  }

  #getHostProblem(): Problem | null {
    const orientation = this.getAttribute('orientation');
    if (orientation !== null && !(TABS_ORIENTATIONS as readonly string[]).includes(orientation)) {
      return { message: `orientation="${orientation}" is not supported. Use "horizontal" or "vertical".` };
    }
    const activation = this.getAttribute('activation');
    if (activation !== null && !(TABS_ACTIVATIONS as readonly string[]).includes(activation)) {
      return { message: `activation="${activation}" is not supported. Use "automatic" or "manual".` };
    }
    return null;
  }

  #getValueProblem(tabs: HTMLElement[]): Problem | null {
    const value = this.getAttribute('value');
    if (value === null || tabs.some((tab) => getTabValue(tab) === value)) return null;
    return { message: `value="${value}" names no tab. Set it to the value of one of the tabs.` };
  }
}

defineElement('artui-tabs', ArtuiTabsElement);

// The tab list is the child marked role="tablist", else the first child;
// every other child is a panel.
function getParts(host: HTMLElement): TabsParts {
  const children = Array.from(host.children).filter((child): child is HTMLElement => child instanceof HTMLElement);
  const list = children.find((child) => child.getAttribute('role') === 'tablist') ?? children[0] ?? null;
  return {
    list,
    tabs: list ? Array.from(list.children).filter((child): child is HTMLElement => child instanceof HTMLElement) : [],
    panels: children.filter((child) => child !== list),
  };
}

function getTabValue(tab: HTMLElement): string {
  return tab.getAttribute('value') ?? '';
}

function getPanelValue(panel: HTMLElement): string {
  return panel.dataset.value ?? '';
}

function getPanelOf(panels: HTMLElement[], tab: HTMLElement): HTMLElement | null {
  const value = getTabValue(tab);
  return value === '' ? null : (panels.find((panel) => getPanelValue(panel) === value) ?? null);
}

function getTabOf(tabs: HTMLElement[], panel: HTMLElement): HTMLElement | null {
  const value = getPanelValue(panel);
  return value === '' ? null : (tabs.find((tab) => getTabValue(tab) === value) ?? null);
}

function isDisabled(tab: HTMLElement): boolean {
  return tab.getAttribute('aria-disabled') === 'true' || (tab as HTMLButtonElement).disabled === true;
}

function getMirroredKey(key: string): string {
  if (key === 'ArrowLeft') return 'ArrowRight';
  if (key === 'ArrowRight') return 'ArrowLeft';
  return key;
}

// Only where the markup left the role out: a role written by someone else,
// such as a nested tabs element put in the wrong place, is reported instead
// of fought over.
function addRole(element: HTMLElement, role: string): void {
  if (!element.hasAttribute('role')) element.setAttribute('role', role);
}

function syncTab(tab: HTMLElement, isSelected: boolean): void {
  addRole(tab, 'tab');
  ensureId(tab, 'artui-tab');
  if (tab.localName === 'button' && !tab.hasAttribute('type')) setAttribute(tab, 'type', 'button');
  setAttribute(tab, 'aria-selected', String(isSelected));
  // Only the selected tab is a Tab stop, so focus entering the list lands
  // on it, also after manual activation moved focus elsewhere.
  setAttribute(tab, 'tabindex', isSelected ? '0' : '-1');
}

// Scrolls the tab list itself, never the page: a tab selected by script,
// find-in-page or on load, or focused with an arrow key, may sit outside a
// list that overflows. The CSS `scroll-behavior` decides whether it animates.
// Whole pixels, rounded away from zero: a browser that keeps scroll offsets in
// whole pixels would otherwise stop short and cut the tab's edge.
function scrollIntoList(list: HTMLElement, tab: HTMLElement): void {
  const listBox = list.getBoundingClientRect();
  const tabBox = tab.getBoundingClientRect();
  const left = roundAwayFromZero(getOverflow(tabBox.left, tabBox.right, listBox.left, listBox.right));
  const top = roundAwayFromZero(getOverflow(tabBox.top, tabBox.bottom, listBox.top, listBox.bottom));
  if (left !== 0) list.scrollLeft += left;
  if (top !== 0) list.scrollTop += top;
}

function getOverflow(start: number, end: number, viewStart: number, viewEnd: number): number {
  if (start < viewStart) return start - viewStart;
  if (end > viewEnd) return Math.min(end - viewEnd, start - viewStart);
  return 0;
}

function roundAwayFromZero(value: number): number {
  return Math.sign(value) * Math.ceil(Math.abs(value));
}

function getListProblem({ list }: TabsParts): Problem | null {
  if (!list) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'It has no tab list. Put a <div role="tablist" aria-label="…"> first, holding a <button type="button" role="tab" value="…"> per tab, then one <div role="tabpanel" data-value="…"> per tab.',
    };
  }
  return getNameProblem(list, { subject: 'The tab list' });
}

function getTabsProblem({ tabs, panels }: TabsParts): Problem | null {
  if (tabs.length === 0) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The tab list has no tabs. Put a <button type="button" role="tab" value="…"> in it for each panel.',
    };
  }

  const seen = new Set<string>();
  for (const [index, tab] of tabs.entries()) {
    const problem = getTabProblem(tab, index, seen) ?? getMissingPanelProblem(tab, panels);
    if (problem) return problem;
    seen.add(getTabValue(tab));
  }
  return null;
}

function getTabProblem(tab: HTMLElement, index: number, seen: Set<string>): Problem | null {
  if (tab instanceof HTMLAnchorElement) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The tab list holds a link to "${tab.getAttribute('href') ?? ''}". A link that opens another page is navigation, not a tab: use <artui-nav> and mark the current page with aria-current="page".`,
    };
  }

  const value = getTabValue(tab);
  const label = value === '' ? String(index + 1) : `"${value}"`;
  if (tab.localName !== 'button') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Tab ${label} is a <${tab.localName}>. Use a <button type="button">, which Enter and Space activate.`,
    };
  }

  const role = tab.getAttribute('role');
  if (role !== null && role !== 'tab') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Tab ${label} has role="${role}". Remove it: the element gives each tab role="tab".`,
    };
  }

  const control = tab.querySelector(INTERACTIVE);
  if (control) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `Tab ${label} contains a control, <${control.localName}>. A tab is one control: move the <${control.localName}> out of the tab list, for example into the panel.`,
    };
  }

  const nameProblem = getNameProblem(tab, { subject: `Tab ${label}`, source: 'text', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;

  if (value === '') {
    return { message: `Tab ${label} has no value. Give each tab a value that matches the data-value of its panel.` };
  }
  if (seen.has(value)) {
    return { message: `Two tabs have value="${value}". Give each tab its own value.` };
  }
  return null;
}

function getMissingPanelProblem(tab: HTMLElement, panels: HTMLElement[]): Problem | null {
  if (getPanelOf(panels, tab)) return null;
  const value = getTabValue(tab);
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `Tab "${value}" has no panel. Add <div role="tabpanel" data-value="${value}"> after the tab list.`,
  };
}

function getPanelsProblem({ tabs, panels }: TabsParts): Problem | null {
  const seen = new Set<string>();
  for (const [index, panel] of panels.entries()) {
    const value = getPanelValue(panel);
    if (value === '') {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `Panel ${index + 1} has no data-value. Give each panel the data-value of its tab, or move this element out of <artui-tabs>.`,
      };
    }
    const role = panel.getAttribute('role');
    if (role !== null && role !== 'tabpanel') {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Panel "${value}" has role="${role}". Remove it: the element gives each panel role="tabpanel".`,
      };
    }
    if (seen.has(value)) {
      return { message: `Two panels have data-value="${value}". Give each panel the value of its own tab.` };
    }
    seen.add(value);
    if (!getTabOf(tabs, panel)) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `Panel "${value}" has no tab. Add <button type="button" role="tab" value="${value}"> to the tab list, or remove the panel.`,
      };
    }
  }
  return null;
}
