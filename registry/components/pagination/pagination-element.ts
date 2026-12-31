import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isDev, reportWarning } from '../../lib/dev-report';
import { createElement, setAttribute } from '../../lib/dom';
import {
  WCAG_INFO_AND_RELATIONSHIPS,
  WCAG_KEYBOARD,
  WCAG_LABEL_IN_NAME,
  WCAG_NAME_ROLE_VALUE,
} from '../../lib/wcag';
import { DEFAULT_JUMP_LABEL, DEFAULT_PAGE_LABEL, fillPagePattern, getItemDrops } from './pagination-pages';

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
  /** The "…" button of a gap, or of a page that stands for hidden pages in a compact row. */
  jump: HTMLButtonElement | null;
}

/** The "…" button and the field open in its place. */
interface Jump {
  button: HTMLButtonElement;
  input: HTMLInputElement;
}

const PAGE_NUMBER = /^\d+$/;
const NOT_A_DIGIT = /\D/g;
/** Marks a "…" button, so no language is needed to tell it from a page. */
const JUMP = 'data-jump';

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
 * (`page-label`) and marks the items with `data-page`.
 *
 * Each "…" is a button named "Go to page" (`jump-label`). A press puts a
 * field in its place; Enter goes to the page typed, and a number past the
 * last page goes to the last page. The typed page fires `artui-page-change`
 * too. A list of links has no URL for a page it does not show, so there the
 * element makes the "…" a button only with `page-href="?page={page}"`, and
 * goes to that URL.
 *
 * In development it reports broken markup.
 */
export class ArtuiPaginationElement extends ArtuiElement {
  /** Names this element wrote, so a name the author wrote is never touched. */
  #writtenNames = new WeakMap<Element, string>();
  #focusedControl: Element | null = null;
  #resultsObserver: MutationObserver | null = null;
  #resizeObserver: ResizeObserver | null = null;
  #jump: Jump | null = null;
  /** The page typed, until the list shows it as current and focus can move to it. */
  #landing: { page: number; from: HTMLButtonElement } | null = null;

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
    this.#syncJumps(items);

    this.#rescueFocus(current?.control ?? null);
    this.#land(current);
    this.#fit();
    this.#closeHiddenJump(current?.control ?? null);
  }

  // React and Vue render the "…" buttons; in hand-written markup the element
  // adds them, where it can go to a typed page.
  #syncJumps(items: Item[]): void {
    const label = this.getAttribute('jump-label') ?? DEFAULT_JUMP_LABEL;
    const canJump = canGoToTypedPage(this, items);
    for (const item of items) {
      if (!item.li || item.kind === 'misplaced') continue;
      const isMark = item.kind === 'gap' || item.li.hasAttribute('data-gap');
      const jump = item.jump ?? (isMark && canJump ? addJump(item.li, item.kind === 'gap') : null);
      if (!jump) continue;
      setAttribute(jump, 'type', 'button');
      this.#name(jump, label);
    }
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
    this.addEventListener('input', (event) => this.#handleInput(event), { signal });
    this.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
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
    if (button && items.some((candidate) => candidate.jump === button)) {
      this.#openJump(button, getPageCount(this, items));
      return;
    }
    // Any other press ends the wait for a typed page.
    this.#landing = null;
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
    // Leaving the field without Enter cancels it.
    if (control === this.#jump?.input) this.#closeJump();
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

  // The field takes the slot of its "…", so the row does not move. Text, not
  // type="number", which hides what is not a number; digits only, and no
  // more of them than the last page has. The placeholder shows the range.
  // No inputmode="numeric": an iPhone's digits-only keypad has no Enter key,
  // and leaving the field cancels, so a page typed there could not be sent.
  #openJump(button: HTMLButtonElement, count: number): void {
    if (!Number.isInteger(count) || count < 1) return;
    const input = createElement('input', {
      type: 'text',
      autocomplete: 'off',
      enterkeyhint: 'go',
      maxlength: String(String(count).length),
      placeholder: `1–${count}`,
      'aria-label': getAccessibleName(button),
    });
    button.after(input);
    this.#jump = { button, input };
    input.focus();
  }

  // The field goes first: the button is hidden while it is there, and a
  // hidden button cannot take focus.
  #closeJump(shouldFocusButton = false): void {
    const jump = this.#jump;
    if (!jump) return;
    this.#jump = null;
    if (this.#focusedControl === jump.input) this.#focusedControl = null;
    jump.input.remove();
    if (shouldFocusButton) jump.button.focus();
  }

  #handleInput(event: Event): void {
    const input = this.#jump?.input;
    if (!input || event.target !== input) return;
    const digits = input.value.replace(NOT_A_DIGIT, '');
    if (digits !== input.value) input.value = digits;
  }

  #handleKeyDown(event: KeyboardEvent): void {
    if (!this.#jump || event.target !== this.#jump.input || event.isComposing) return;
    if (event.key === 'Escape') {
      // Escape closes the field only, not a dialog around the pagination.
      event.preventDefault();
      this.#closeJump(true);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      this.#goToTypedPage(this.#jump);
    }
  }

  // A number past the last page goes to the last page, and 0 to the first:
  // the reader lands on the nearest page that exists, with no error to read.
  #goToTypedPage({ button, input }: Jump): void {
    const typed = input.value === '' ? null : Number(input.value);
    this.#closeJump(true);
    if (typed === null) return;

    const items = getItems(this);
    const count = getPageCount(this, items);
    const page = Math.min(Math.max(typed, 1), count);
    this.#landing = { page, from: button };
    if (page === getCurrentItems(items)[0]?.page) return;

    this.#waitForResults();
    this.emit<PaginationPageChangeDetail>('artui-page-change', { page });
    const pattern = this.getAttribute('page-href');
    if (pattern !== null && isLinks(items)) location.assign(fillPagePattern(pattern, page, count));
  }

  // Focus waits on the "…" until the list shows the typed page as current,
  // then moves to it, so a screen reader says where the reader landed. Focus
  // the reader moved elsewhere is theirs.
  #land(current: Item | undefined): void {
    const landing = this.#landing;
    if (!landing) return;
    const active = document.activeElement;
    if (active !== landing.from && active !== null && active !== document.body) {
      this.#landing = null;
      return;
    }
    if (current?.page !== landing.page || !(current.control instanceof HTMLElement)) return;
    this.#landing = null;
    current.control.focus();
  }

  // A row that got narrower or wider can hide the "…" being typed in.
  #closeHiddenJump(current: Element | null): void {
    const jump = this.#jump;
    if (!jump) return;
    const li = jump.input.closest('li');
    if (li && jump.input.isConnected && isJumpShown(li, this.getAttribute('data-fit'))) return;
    this.#closeJump();
    if (current instanceof HTMLElement && current.isConnected) current.focus();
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
      items.push({ li: null, control: child, kind: hasSeenList ? 'next' : 'previous', page: null, jump: null });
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
  const control = li.querySelector<HTMLAnchorElement | HTMLButtonElement>(`:scope > a, :scope > button:not([${JUMP}])`);
  const jump = li.querySelector<HTMLButtonElement>(`:scope > button[${JUMP}]`);
  if (!control) return { li, control, kind: 'gap', page: null, jump };
  const text = control.textContent?.trim() ?? '';
  if (!PAGE_NUMBER.test(text)) return { li, control, kind: 'misplaced', page: null, jump };
  return { li, control, kind: 'page', page: Number(text), jump };
}

function isLinks(items: Item[]): boolean {
  return items.some((item) => item.control?.localName === 'a');
}

/** Buttons fire an event for any page. Links need the URL of a page the list does not show. */
function canGoToTypedPage(host: HTMLElement, items: Item[]): boolean {
  if (isLinks(items)) return host.hasAttribute('page-href');
  return items.some((item) => item.control !== null);
}

// A gap's "…" moves into its button, so the author's own text stays. A page
// that stands for hidden pages keeps its link and gets a button beside it.
function addJump(li: HTMLLIElement, isGap: boolean): HTMLButtonElement {
  const button = createElement('button', { type: 'button', [JUMP]: '' });
  if (isGap) button.append(...Array.from(li.childNodes));
  if (button.textContent?.trim() === '') button.textContent = '…';
  li.append(button);
  return button;
}

/** Whether the row shows the "…" of this item: the CSS hides it with the item, and in a page's item unless the page stands for hidden ones. */
function isJumpShown(li: HTMLLIElement, fit: string | null): boolean {
  if (fit === 'minimal') return false;
  const isPage = li.hasAttribute('data-page');
  if (fit === 'compact') return li.getAttribute('data-drop') !== 'compact' && (!isPage || li.hasAttribute('data-gap'));
  return !isPage;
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
  return getPlacementMisuse(items) ?? getControlMisuse(items) ?? getStepNameMisuse(items) ?? getJumpNameMisuse(items) ?? getPatternMisuse(host) ?? getHrefPatternMisuse(host) ?? getCurrentMisuse(host, items) ?? getNumberNameMisuse(items) ?? getEndMisuse(host, items) ?? getResultsMisuse(host, items);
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

// The element names a "…" button that has no aria-label; an empty one the
// author wrote stays, and leaves "…" as the whole name.
function getJumpNameMisuse(items: Item[]): Problem | null {
  const unnamed = items.find((item) => item.jump && item.jump.getAttribute('aria-label')?.trim() === '');
  if (!unnamed) return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `A "…" button has an empty aria-label, so a screen reader says "button" and nothing else. Name it for what it does, such as "${DEFAULT_JUMP_LABEL}".`,
  };
}

function getHrefPatternMisuse(host: HTMLElement): Problem | null {
  const pattern = host.getAttribute('page-href');
  if (pattern === null || pattern.includes('{page}')) return null;
  return {
    message: `page-href="${pattern}" has no {page}, so every typed page would lead to the same URL. Write it like "?page={page}".`,
  };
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
