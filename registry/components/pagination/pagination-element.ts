import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isDev, reportWarning } from '../../lib/dev-report';
import { setAttribute } from '../../lib/dom';
import {
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_KEYBOARD,
  WCAG_LABEL_IN_NAME,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';
import { DEFAULT_PAGE_LABEL, fillPagePattern, getItemDrops } from './pagination-pages';

import './pagination.css';

import type { Problem } from '../../lib/dev-report';
import type { PageFit, PageItem } from './pagination-pages';

/** `detail` of the `artui-page-change` event: the page a button asks for. */
export interface PaginationPageChangeDetail {
  page: number;
}

/** Names screen readers already announce as the landmark's role. The layers reject them at compile time. */
export const PAGINATION_ROLE_NAMES = ['nav', 'Nav', 'NAV', 'navigation', 'Navigation', 'NAVIGATION'] as const;

/** One item of the pagination, read from the markup. */
interface Item {
  /** The list item of a page or gap; null for Previous and Next, which sit outside the list. */
  li: HTMLLIElement | null;
  /** The link or button, or null for a gap. */
  control: HTMLAnchorElement | HTMLButtonElement | null;
  /** `misplaced`: a control in the list that shows no page number. */
  kind: 'page' | 'previous' | 'next' | 'gap' | 'misplaced';
  /** The page number it shows, for a page. */
  page: number | null;
}

const PAGE_NUMBER = /^\d+$/;

/**
 * `<artui-pagination>` around a `<nav>` of the pages of a long list:
 *
 * ```html
 * <artui-pagination>
 *   <nav aria-label="Pagination">
 *     <a href="?page=3" rel="prev" aria-label="Previous page"></a>
 *     <ul>
 *       <li><a href="?page=1">1</a></li>
 *       <li>…</li>
 *       <li><a href="?page=4" aria-current="page">4</a></li>
 *     </ul>
 *     <a href="?page=5" rel="next" aria-label="Next page"></a>
 *   </nav>
 * </artui-pagination>
 * ```
 *
 * Links work without script. With `<button type="button">`s instead, the
 * list updates in place: a press fires `artui-page-change` with the page,
 * and with `results="<id>"` the element moves focus to that element once
 * the app has changed it.
 *
 * The pagination is always one row, and Previous and Next never move as the
 * reader pages. They sit outside the list, as chevron icons drawn in CSS,
 * named by the `aria-label` the author writes; on the first page of links,
 * an empty `<span>` holds Previous's place, and on the last, Next's. Every
 * page shows as many items, and `data-digits` (the digits of the last page)
 * makes every slot as wide. When the row does not fit, the element sets
 * `data-fit="compact"` (the pages around the current one give way, as
 * marked by `data-drop` and `data-gap` on the items) or `data-fit="minimal"`
 * (the current page alone). It names each page link "Page 4"
 * (`page-label`) and marks the items with `data-page`. In development it
 * reports broken markup.
 */
export class ArtuiPaginationElement extends ArtuiElement {
  /** Names this element wrote, so a name the author wrote is never touched. */
  #writtenNames = new WeakMap<Element, string>();
  #focusedControl: Element | null = null;
  #resultsObserver: MutationObserver | null = null;
  #resizeObserver: ResizeObserver | null = null;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#stopWaitingForResults();
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
  }

  protected sync(): void {
    const items = getItems(this);
    const pageLabel = this.getAttribute('page-label') ?? DEFAULT_PAGE_LABEL;
    const count = getPageCount(this, items);

    setAttribute(this, 'data-digits', Number.isInteger(count) && count > 0 ? String(String(count).length) : null);
    for (const item of items) {
      if (item.li) setAttribute(item.li, 'data-page', item.page === null ? null : String(item.page));
      if (item.page !== null && item.control) this.#name(item.control, fillPagePattern(pageLabel, item.page, count));
    }
    const current = getCurrentItems(items)[0];
    markDrops(items, current?.page ?? null, count);

    this.#rescueFocus(current?.control ?? null);
    this.#fit();
  }

  // The widest row that fits, tried from full to minimal. Nothing paints in
  // between. A fixed breakpoint cannot know the slots' width, their number
  // or the room a sidebar leaves.
  #fit(): void {
    const nav = getNav(this);
    const list = nav ? getList(nav) : null;
    if (!list) return;
    this.#watchSize();
    for (const fit of ['full', 'compact', 'minimal'] as const satisfies readonly PageFit[]) {
      setAttribute(this, 'data-fit', fit === 'full' ? null : fit);
      if (list.scrollWidth <= list.clientWidth) return;
    }
  }

  // Created on the first update rather than assumed, so a test environment
  // without ResizeObserver still renders. A frame later: a change made while
  // the observer delivers is a loop to the browser.
  #watchSize(): void {
    if (this.#resizeObserver || typeof ResizeObserver !== 'function') return;
    this.#resizeObserver = new ResizeObserver(() => requestAnimationFrame(() => this.requestUpdate()));
    this.#resizeObserver.observe(this);
  }

  protected override validate(): Problem | null {
    const nav = getNav(this);
    if (!nav) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: 'Put a <nav> directly inside <artui-pagination>, holding a <ul> of the pages.',
      };
    }
    const problem = getNameMisuse(nav) ?? getMarkupMisuse(this, nav);
    if (isDev()) reportWarning(this, problem ? null : getDuplicateNameMisuse(this, nav));
    return problem;
  }

  protected override listen(signal: AbortSignal): void {
    // Capture, so a press on a button marked aria-disabled never reaches the
    // app's own click handler.
    this.addEventListener('click', (event) => this.#handleClick(event), { capture: true, signal });
    this.addEventListener('focusin', (event) => (this.#focusedControl = event.target as Element), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    document.addEventListener('focusin', (event) => this.#handleDocumentFocusIn(event), { signal });
  }

  #name(control: Element, name: string): void {
    const current = control.getAttribute('aria-label');
    if (current !== null && current !== this.#writtenNames.get(control)) return;
    setAttribute(control, 'aria-label', name);
    this.#writtenNames.set(control, name);
  }

  #handleClick(event: MouseEvent): void {
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    const items = getItems(this);
    const item = items.find((candidate) => candidate.control === button);
    if (!button || !item) return;
    if (button.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
      event.stopImmediatePropagation();
      return;
    }

    const current = getCurrentItems(items)[0]?.page ?? null;
    const target = getTargetPage(item, current);
    if (target === null || target === current || target < 1 || target > getPageCount(this, items)) return;
    // Watching starts before the event, so results the app swaps in
    // synchronously are seen too.
    this.#waitForResults();
    this.emit<PaginationPageChangeDetail>('artui-page-change', { page: target });
  }

  // Link mode lands the reader at the top of the new list; this does the
  // same for the list that updated in place, once the new results are in.
  #waitForResults(): void {
    this.#stopWaitingForResults();
    const results = getResults(this);
    if (!results) return;
    this.#resultsObserver = new MutationObserver(() => {
      this.#stopWaitingForResults();
      if (!results.isConnected) return;
      if (!results.matches('a[href], button, input, select, textarea, [tabindex]')) results.setAttribute('tabindex', '-1');
      results.focus();
    });
    this.#resultsObserver.observe(results, { childList: true, subtree: true, characterData: true });
  }

  #stopWaitingForResults(): void {
    this.#resultsObserver?.disconnect();
    this.#resultsObserver = null;
  }

  // Focus the reader moved elsewhere is theirs: the results must not take it.
  #handleDocumentFocusIn(event: FocusEvent): void {
    if (event.target instanceof Node && !this.contains(event.target)) this.#stopWaitingForResults();
  }

  // Focus that left a control still on the page went where the reader sent
  // it; only a control that was removed leaves focus to rescue.
  #handleFocusOut(event: FocusEvent): void {
    const control = event.target as Element;
    queueMicrotask(() => {
      if (control.isConnected && this.#focusedControl === control) this.#focusedControl = null;
    });
  }

  // A list rewritten after a press can take the pressed button with it, and
  // focus would drop to the page. It goes to the current page instead.
  #rescueFocus(current: Element | null): void {
    const focused = this.#focusedControl;
    if (!focused || focused.isConnected) return;
    this.#focusedControl = null;
    const active = document.activeElement;
    if (current instanceof HTMLElement && (active === null || active === document.body)) current.focus();
  }
}

defineElement('artui-pagination', ArtuiPaginationElement);

function getNav(host: HTMLElement): HTMLElement | null {
  return host.querySelector(':scope > nav');
}

function getList(nav: HTMLElement): HTMLElement | null {
  return nav.querySelector(':scope > ul, :scope > ol');
}

/**
 * Previous, the pages and gaps of the list, and Next, in order. A control
 * before the list is Previous and one after it is Next, so no marker and no
 * language is needed to tell them apart; an empty placeholder is skipped.
 * In the list, a control showing a number is a page.
 */
function getItems(host: HTMLElement): Item[] {
  const nav = getNav(host);
  const list = nav ? getList(nav) : null;
  if (!nav || !list) return [];
  const items: Item[] = [];
  let hasSeenList = false;
  for (const child of nav.children) {
    if (child === list) {
      hasSeenList = true;
      items.push(...[...list.querySelectorAll<HTMLLIElement>(':scope > li')].map(getListItem));
    } else if (child instanceof HTMLAnchorElement || child instanceof HTMLButtonElement) {
      items.push({ li: null, control: child, kind: hasSeenList ? 'next' : 'previous', page: null });
    }
  }
  return items;
}

/** Writes which items give way when the row does not fit; see getItemDrops. */
function markDrops(items: Item[], page: number | null, count: number): void {
  const listed = items.filter((item) => item.kind === 'page' || item.kind === 'gap');
  const drops =
    page === null ? [] : getItemDrops(listed.map((item): PageItem => item.page ?? 'gap'), page, count);
  listed.forEach((item, index) => {
    const li = item.li as HTMLLIElement;
    setAttribute(li, 'data-drop', drops[index]?.drop ?? null);
    setAttribute(li, 'data-gap', drops[index]?.isGapMark ?? false);
  });
}

function getListItem(li: HTMLLIElement): Item {
  const control = li.querySelector<HTMLAnchorElement | HTMLButtonElement>(':scope > a, :scope > button');
  if (!control) return { li, control, kind: 'gap', page: null };
  const text = control.textContent?.trim() ?? '';
  if (!PAGE_NUMBER.test(text)) return { li, control, kind: 'misplaced', page: null };
  return { li, control, kind: 'page', page: Number(text) };
}

function getCurrentItems(items: Item[]): Item[] {
  return items.filter((item) => {
    const value = item.control?.getAttribute('aria-current');
    return value != null && value !== 'false';
  });
}

/** page-count, or the highest page in the list. */
function getPageCount(host: HTMLElement, items: Item[]): number {
  const attribute = host.getAttribute('page-count');
  if (attribute !== null && attribute.trim() !== '') return Number(attribute);
  return Math.max(0, ...items.map((item) => item.page ?? 0));
}

function getTargetPage(item: Item, current: number | null): number | null {
  if (item.kind === 'page') return item.page;
  if (current === null) return null;
  if (item.kind === 'previous') return current - 1;
  if (item.kind === 'next') return current + 1;
  return null;
}

function getResults(host: HTMLElement): HTMLElement | null {
  const id = host.getAttribute('results');
  if (!id) return null;
  return (host.getRootNode() as Document | ShadowRoot).getElementById(id);
}

function getNameMisuse(nav: HTMLElement): Problem | null {
  const problem = getNameProblem(nav, { subject: 'The <nav>' });
  if (problem) return problem;
  const name = getAccessibleName(nav);
  if (!(PAGINATION_ROLE_NAMES as readonly string[]).includes(name.toLowerCase())) return null;
  return {
    message: `The <nav> is named "${name}", which screen readers already say as its role. Name it for what it holds, such as "Pagination" or "Search results pages".`,
  };
}

function getMarkupMisuse(host: HTMLElement, nav: HTMLElement): Problem | null {
  if (!getList(nav)) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'The pages are not in a list. Put each link or button in an <li> of a <ul> directly inside the <nav>, so screen readers say how many there are.',
    };
  }
  const items = getItems(host);
  return getPlacementMisuse(items) ?? getControlMisuse(items) ?? getStepNameMisuse(items) ?? getPatternMisuse(host) ?? getCurrentMisuse(host, items) ?? getNumberNameMisuse(items) ?? getEndMisuse(host, items) ?? getResultsMisuse(host, items);
}

// Previous and Next belong outside the list: only there can the CSS keep
// them in their own columns at the two ends of the row.
function getPlacementMisuse(items: Item[]): Problem | null {
  const misplaced = items.find((item) => item.kind === 'misplaced');
  if (!misplaced?.control) return null;
  return {
    message: `The ${getControlName(misplaced.control)} "${getAccessibleName(misplaced.control)}" in the list shows no page number. Put Previous and Next directly in the <nav>, before and after the <ul>, and show each page's number in the list.`,
  };
}

function getControlMisuse(items: Item[]): Problem | null {
  const controls = items.flatMap((item) => item.control ?? []);
  const links = controls.filter((control) => control.localName === 'a');
  if (links.length > 0 && links.length < controls.length) {
    return {
      message:
        'The list mixes links and buttons. Use links when every page has its own URL, or buttons when the list updates in place; not both.',
    };
  }
  if (links.some((link) => !link.hasAttribute('href'))) {
    return {
      wcag: WCAG_KEYBOARD,
      message: 'A page link has no href, so Tab skips it and Enter does nothing. Give every link the URL of its page.',
    };
  }
  if (links.some((link) => link.getAttribute('aria-disabled') === 'true')) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message:
        'A link cannot be disabled: it still leads somewhere. On the first page put an empty <span aria-hidden="true"></span> in place of Previous, and on the last in place of Next.',
    };
  }
  if (controls.some((control) => control.localName === 'button' && control.getAttribute('type') !== 'button')) {
    return { message: 'A page button has no type="button". Add it, so the button cannot submit a form.' };
  }
  return null;
}

// Previous and Next show only an icon, so without aria-label a screen
// reader says "link" and nothing else.
function getStepNameMisuse(items: Item[]): Problem | null {
  for (const item of items) {
    if ((item.kind !== 'previous' && item.kind !== 'next') || !item.control) continue;
    if (getAccessibleName(item.control) !== '') continue;
    const step = item.kind === 'previous' ? 'Previous' : 'Next';
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `${step} has no accessible name: its icon says nothing to a screen reader. Give the ${getControlName(item.control)} aria-label="${step} page".`,
    };
  }
  return null;
}

function getPatternMisuse(host: HTMLElement): Problem | null {
  const pattern = host.getAttribute('page-label');
  if (pattern === null || pattern.includes('{page}')) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `page-label="${pattern}" has no {page}, so it cannot say which page. Write it like "${DEFAULT_PAGE_LABEL}".`,
  };
}

function getCurrentMisuse(host: HTMLElement, items: Item[]): Problem | null {
  const current = getCurrentItems(items);
  if (current.length === 0) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'No page is marked as current. Give the link or button of the page shown aria-current="page".',
    };
  }
  if (current.length > 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `${current.length} pages are marked as current. Mark only the page shown with aria-current="page".`,
    };
  }
  const item = current[0] as Item;
  const value = item.control?.getAttribute('aria-current');
  if (value !== 'page') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The current page has aria-current="${value}". Write aria-current="page", so screen readers say "current page".`,
    };
  }
  if (item.page === null) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The current item "${item.control?.textContent?.trim()}" is not a page number. Mark the number of the page shown with aria-current="page".`,
    };
  }
  const count = getPageCount(host, items);
  if (!Number.isInteger(count) || count < 1) {
    return { message: `page-count is ${host.getAttribute('page-count')}. A list of pages has at least one page.` };
  }
  if (item.page < 1) return { message: `Page ${item.page} is current, but pages start at 1.` };
  if (item.page > count) return { message: `Page ${item.page} is current, but there are ${count} pages.` };
  return null;
}

// "Page 4" says what a bare "4" does not, and keeps the 4 a voice user
// reads off the screen in the name (WCAG 2.5.3).
function getNumberNameMisuse(items: Item[]): Problem | null {
  for (const item of items) {
    if (item.page === null || !item.control) continue;
    const name = getAccessibleName(item.control, 'text');
    const number = String(item.page);
    if (!name.includes(number)) {
      return {
        wcag: WCAG_LABEL_IN_NAME,
        message: `The ${getControlName(item.control)} to page ${number} is named "${name}", which leaves out the ${number} it shows. Name it like "Page ${number}".`,
      };
    }
    if (name === number) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The ${getControlName(item.control)} to page ${number} is named "${number}", which screen readers say as a bare number. Name it like "Page ${number}".`,
      };
    }
  }
  return null;
}

function getControlName(control: Element): string {
  return control.localName === 'a' ? 'link' : 'button';
}

function getEndMisuse(host: HTMLElement, items: Item[]): Problem | null {
  const current = getCurrentItems(items)[0]?.page ?? null;
  const count = getPageCount(host, items);
  const isLinks = items.some((item) => item.control?.localName === 'a');
  const previous = items.find((item) => item.kind === 'previous');
  const next = items.find((item) => item.kind === 'next');
  const isPreviousLive = previous?.control?.getAttribute('aria-disabled') !== 'true';
  const isNextLive = next?.control?.getAttribute('aria-disabled') !== 'true';

  if (isLinks && previous && current === 1) {
    return { message: 'Replace the Previous link on the first page with an empty <span aria-hidden="true"></span>: there is no page before it, a link cannot be disabled, and the span keeps the arrow in its place.' };
  }
  if (isLinks && next && current === count) {
    return { message: 'Replace the Next link on the last page with an empty <span aria-hidden="true"></span>: there is no page after it, a link cannot be disabled, and the span keeps the arrow in its place.' };
  }
  if (!isLinks && previous && isPreviousLive && current === 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Mark Previous aria-disabled="true" on the first page, so it stays focusable but says it does nothing.',
    };
  }
  if (!isLinks && next && isNextLive && current === count) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Mark Next aria-disabled="true" on the last page, so it stays focusable but says it does nothing.',
    };
  }
  return null;
}

function getResultsMisuse(host: HTMLElement, items: Item[]): Problem | null {
  const id = host.getAttribute('results');
  if (!id || getResults(host)) return null;
  const isButtons = items.some((item) => item.control?.localName === 'button');
  if (!isButtons) return null;
  return {
    message: `results="${id}" points at no element. Use the id of the heading or region the results start with.`,
  };
}

// Two landmarks with one name are two "Pagination"s in a screen reader's
// landmark list. A warning, not an error: the page may be mid-render, and
// the other nav is not this element's to fix.
function getDuplicateNameMisuse(host: HTMLElement, nav: HTMLElement): Problem | null {
  const name = getAccessibleName(nav);
  const root = host.getRootNode() as Document | ShadowRoot;
  const isDuplicate = [...root.querySelectorAll('nav')].some(
    (other) => other !== nav && getAccessibleName(other).toLowerCase() === name.toLowerCase(),
  );
  if (!isDuplicate) return null;
  return {
    message: `Another navigation on this page is also named "${name}". Give each <nav> its own name, such as "Pagination, top" and "Pagination, bottom".`,
  };
}
