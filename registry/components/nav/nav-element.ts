import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isDev, reportWarning } from '../../lib/dev-report';
import { setAttribute } from '../../lib/dom';
import { WCAG_FOCUS_ORDER, WCAG_INFO_AND_RELATIONSHIPS } from '../../lib/wcag';

import './nav.css';

import type { Problem } from '../../lib/dev-report';
import type { CommandEvent } from '../../lib/dom-types';

/** `detail` of the `artui-open-change` event: whether the folded menu is now open. */
export interface NavOpenChangeDetail {
  open: boolean;
}

/** `detail` of the `artui-current-change` event: the link of the section now in view, if any. */
export interface NavCurrentChangeDetail {
  link: HTMLAnchorElement | null;
}

/** Names screen readers already announce as the landmark's role. The layers reject them at compile time. */
export const NAV_ROLE_NAMES = ['nav', 'Nav', 'NAV', 'navigation', 'Navigation', 'NAVIGATION'] as const;

const TOGGLE_COMMAND = '--toggle';
// A direct child only: a --toggle button deeper in the links belongs to
// another component, such as an accordion.
const TOGGLE = `:scope > button[command="${TOGGLE_COMMAND}"]`;
// The top quarter of the viewport: where people read, and where an in-page
// link lands its section. The section crossing it is the current one.
const READING_LINE = 0.25;
const READING_AREA = `0px 0px -${(1 - READING_LINE) * 100}% 0px`;
// How long the page must stop scrolling before a scroll counts as done.
// scrollend would say it exactly, but Safari before 26.2 never fires it.
const SCROLL_SETTLE_MS = 120;

/**
 * `<artui-nav>` around a `<nav>` of links, optionally with a toggle that
 * folds them away on narrow screens:
 *
 * ```html
 * <artui-nav spy>
 *   <nav aria-label="Main">
 *     <button type="button" commandfor="main-links" command="--toggle">Menu</button>
 *     <ul id="main-links">
 *       <li><a href="#about">About</a></li>
 *       <li data-fold><button type="button">Log out</button></li>
 *     </ul>
 *   </nav>
 * </artui-nav>
 * ```
 *
 * CSS decides when the links fold: they are folded while the toggle is
 * displayed. Folded, the toggle opens and closes them as a disclosure
 * (`aria-expanded`, `data-open` on the host) and the closed links are
 * `inert`. A link, a `data-fold` action, Escape, a click outside, focus
 * leaving the nav or the links unfolding close the menu again.
 *
 * With `spy`, the link to the section crossing the top quarter of the
 * viewport gets `aria-current="location"`, and above the first section no
 * link has it. The element fires
 * `artui-open-change` and `artui-current-change`.
 */
export class ArtuiNavElement extends ArtuiElement {
  #isOpen = false;
  #isFolded = false;
  #shouldAnnounceClose = false;
  #shouldAnnounceNoCurrent = false;
  #isWatchingPage = false;
  #resizeObserver: ResizeObserver | null = null;
  #watchedToggle: Element | null = null;
  #sectionObserver: IntersectionObserver | null = null;
  #viewObserver: IntersectionObserver | null = null;
  #sections: Element[] = [];
  /** Sections crossing the reading area. */
  #visibleSections = new Set<Element>();
  /** Sections anywhere in the viewport. */
  #inViewSections = new Set<Element>();
  #currentSection: Element | null = null;
  /** The section of a link just followed: current until the reader scrolls on their own. */
  #heldSection: Element | null = null;
  #hasReaderScrolled = false;
  #scrollTimer: ReturnType<typeof setTimeout> | undefined;
  /** Links this element gave aria-current="location", so a value the app set is never touched. */
  #markedLinks = new Set<HTMLAnchorElement>();

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    this.#watchedToggle = null;
    this.#isWatchingPage = false;
    this.#stopSpy();
    this.#isOpen = false;
  }

  protected sync(): void {
    const nav = getNav(this);
    const toggle = nav?.querySelector<HTMLButtonElement>(TOGGLE) ?? null;
    const panel = nav && toggle ? getPanel(nav, toggle) : null;

    this.#watchToggle(toggle);
    this.#isFolded = toggle !== null && panel !== null && isDisplayed(toggle);
    if (!this.#isFolded && this.#isOpen) {
      this.#isOpen = false;
      this.#shouldAnnounceClose = true;
    }

    setAttribute(this, 'data-folded', this.#isFolded);
    setAttribute(this, 'data-open', this.#isOpen);
    if (toggle && panel) {
      setAttribute(toggle, 'aria-controls', panel.id);
      setAttribute(toggle, 'aria-expanded', String(this.#isOpen));
      setAttribute(panel, 'inert', this.#isFolded && !this.#isOpen);
    }
    this.#syncSpy(nav);

    if (this.#shouldAnnounceClose) {
      this.#shouldAnnounceClose = false;
      this.emit<NavOpenChangeDetail>('artui-open-change', { open: false });
    }
    if (this.#shouldAnnounceNoCurrent) {
      this.#shouldAnnounceNoCurrent = false;
      this.emit<NavCurrentChangeDetail>('artui-current-change', { link: null });
    }
  }

  protected override validate(): Problem | null {
    const nav = getNav(this);
    if (!nav) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: 'Put a <nav> directly inside <artui-nav>, holding the links.',
      };
    }
    const problem =
      getNameMisuse(nav) ?? getLinksMisuse(nav) ?? getToggleMisuse(this, nav) ?? this.#getSpyMisuse(nav);
    if (isDev()) reportWarning(this, problem ? null : getDuplicateNameMisuse(this, nav));
    return problem;
  }

  protected override listen(signal: AbortSignal): void {
    // `command` does not bubble, hence capture.
    this.addEventListener('command', (event) => this.#handleCommand(event as CommandEvent), { capture: true, signal });
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    this.addEventListener('focusout', (event) => this.#handleFocusOut(event), { signal });
    // The browser leaves a control that is partly in view where it is, so one
    // at the clipped end of a row too long for the bar would take focus unseen.
    this.addEventListener('focusin', (event) => this.#handleFocusIn(event), { signal });
    // On the document: Safari gives a clicked button no focus, so Escape can
    // arrive at the body while the menu is open.
    document.addEventListener('keydown', (event) => this.#handleKeyDown(event), { signal });
    document.addEventListener('click', (event) => this.#handleDocumentClick(event), { signal });
    window.addEventListener('resize', () => this.requestUpdate(), { passive: true, signal });
    window.addEventListener('scroll', () => this.#handleScroll(), { passive: true, signal });
    // What only a person does: a scroll that follows one is theirs, not the
    // smooth scroll of a link they followed.
    for (const type of ['wheel', 'touchmove', 'keydown', 'pointerdown']) {
      document.addEventListener(type, () => this.#noteReaderInput(), { capture: true, passive: true, signal });
    }
  }

  #handleFocusIn(event: FocusEvent): void {
    if (event.target instanceof HTMLElement && !this.#isFolded) revealInList(event.target);
  }

  #setOpen(shouldOpen: boolean): void {
    if (shouldOpen === this.#isOpen) return;
    this.#isOpen = shouldOpen;
    this.update();
    this.emit<NavOpenChangeDetail>('artui-open-change', { open: shouldOpen });
  }

  #getToggle(): HTMLButtonElement | null {
    return getNav(this)?.querySelector<HTMLButtonElement>(TOGGLE) ?? null;
  }

  // The toggle's box appears and disappears with its `display`, so watching
  // it catches every way a skin can fold the links: a media query, a
  // container query or a class on an ancestor.
  #watchToggle(toggle: Element | null): void {
    if (toggle === this.#watchedToggle) return;
    const observer = this.#getResizeObserver();
    if (this.#watchedToggle) observer.unobserve(this.#watchedToggle);
    if (toggle) observer.observe(toggle);
    this.#watchedToggle = toggle;
  }

  // Sections come and go with the page, as a route change swaps them, and
  // the page's height changes with them: Gesso's header watched it too.
  #watchPage(shouldWatch: boolean): void {
    if (shouldWatch === this.#isWatchingPage) return;
    this.#isWatchingPage = shouldWatch;
    if (shouldWatch) this.#getResizeObserver().observe(document.body);
    else this.#resizeObserver?.unobserve(document.body);
  }

  #getResizeObserver(): ResizeObserver {
    this.#resizeObserver ??= new ResizeObserver(() => this.requestUpdate());
    return this.#resizeObserver;
  }

  #handleCommand(event: CommandEvent): void {
    if (event.command !== TOGGLE_COMMAND || event.source !== this.#getToggle()) return;
    // Not folded, the toggle is hidden; a script click must not open a menu nobody sees.
    if (!this.#isFolded) return;
    this.#setOpen(!this.#isOpen);
  }

  #handleClick(event: MouseEvent): void {
    const target = event.target instanceof Element ? event.target.closest('a[href], button') : null;
    if (!target) return;
    if (target.localName === 'a') this.#holdSectionOf(target as HTMLAnchorElement, event);
    if (!this.#isOpen) return;
    const toggle = this.#getToggle();
    const nav = getNav(this);
    const panel = nav && toggle ? getPanel(nav, toggle) : null;
    if (!panel || !panel.contains(target)) return;

    const isAction = target.closest('[data-fold]') !== null;
    if (target.localName !== 'a' && !isAction) return;
    const hadFocus = this.contains(document.activeElement);
    this.#setOpen(false);
    // Following a link, the navigation decides where focus goes. An action
    // stays on this page: once its own click handlers have run, focus that
    // is still in the nav goes to the toggle, not into the inert links.
    if (target.localName !== 'a') setTimeout(() => this.#settleFocus(hadFocus));
  }

  #settleFocus(hadFocus: boolean): void {
    const active = document.activeElement;
    const layer = active?.closest('dialog[open], [popover]');
    if (layer && !this.contains(layer)) {
      this.#returnFocusAfter(layer);
      return;
    }
    if (hadFocus && (isFocusLost(active) || this.contains(active))) this.#getToggle()?.focus();
  }

  // A dialog or popover the action opened gives focus back to that action
  // when it closes. The action is in the closed, inert links by then, so
  // focus would drop to the page; it goes to the toggle instead.
  #returnFocusAfter(layer: Element): void {
    const stop = new AbortController();
    const handleClose = (event: Event): void => {
      if (event.type === 'toggle' && (event as ToggleEvent).newState !== 'closed') return;
      stop.abort();
      if (!this.isConnected || this.#isOpen) return;
      // Browsers fire close while focus still sits in the closed layer, and
      // move it to the page only later.
      const active = document.activeElement;
      const isStranded =
        isFocusLost(active) ||
        (active !== null && layer.contains(active)) ||
        (active !== null && this.contains(active) && active.closest('[inert]') !== null);
      if (isStranded) this.#getToggle()?.focus();
    };
    layer.addEventListener('close', handleClose, { signal: stop.signal });
    layer.addEventListener('toggle', handleClose, { signal: stop.signal });
  }

  #handleKeyDown(event: KeyboardEvent): void {
    if (!this.#isOpen || event.key !== 'Escape' || event.defaultPrevented) return;
    const hadFocus = this.contains(document.activeElement);
    this.#setOpen(false);
    if (hadFocus) this.#getToggle()?.focus();
  }

  #handleDocumentClick(event: MouseEvent): void {
    if (this.#isOpen && !event.composedPath().includes(this)) this.#setOpen(false);
  }

  // An open menu left behind would cover what Tab moves to (WCAG 2.4.11).
  #handleFocusOut(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (!this.#isOpen || !(next instanceof Element) || this.contains(next)) return;
    this.#setOpen(false);
    const layer = next.closest('dialog[open], [popover]');
    if (layer) this.#returnFocusAfter(layer);
  }

  // A followed link's section is current at once, even when it is too short
  // to reach the reading area, so the click is never contradicted.
  #holdSectionOf(link: HTMLAnchorElement, event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    if (!this.#sections.length) return;
    const section = getSection(link);
    if (!section || !this.#sections.includes(section) || !getSectionLinks(getNav(this) as HTMLElement).includes(link)) {
      return;
    }
    this.#heldSection = section;
    this.#hasReaderScrolled = false;
    this.#pickCurrent();
  }

  #noteReaderInput(): void {
    if (this.#heldSection) this.#hasReaderScrolled = true;
  }

  #handleScroll(): void {
    if (!this.#sections.length) return;
    clearTimeout(this.#scrollTimer);
    this.#scrollTimer = setTimeout(() => {
      if (this.#hasReaderScrolled) this.#heldSection = null;
      this.#pickCurrent();
    }, SCROLL_SETTLE_MS);
  }

  #syncSpy(nav: HTMLElement | null): void {
    const isSpying = nav !== null && this.hasAttribute('spy');
    this.#watchPage(isSpying);
    if (!nav || !isSpying) {
      this.#stopSpy();
      this.#markCurrent([]);
      return;
    }
    const links = getSectionLinks(nav);
    this.#observeSections(getSections(links));
    this.#markCurrent(links);
  }

  #observeSections(sections: Element[]): void {
    const isSame =
      this.#sectionObserver !== null &&
      sections.length === this.#sections.length &&
      sections.every((section, index) => section === this.#sections[index]);
    if (isSame) return;

    this.#sectionObserver?.disconnect();
    this.#sections = sections;
    if (this.#currentSection && !sections.includes(this.#currentSection)) {
      this.#currentSection = null;
      this.#shouldAnnounceNoCurrent = true;
    }
    if (this.#heldSection && !sections.includes(this.#heldSection)) this.#heldSection = null;
    this.#visibleSections = new Set([...this.#visibleSections].filter((section) => sections.includes(section)));
    this.#inViewSections = new Set([...this.#inViewSections].filter((section) => sections.includes(section)));
    this.#viewObserver?.disconnect();
    // The document as root, not the default: inside a frame the default is the window of the
    // page around it, and the reading area would be measured there.
    this.#viewObserver = new IntersectionObserver(
      (entries) => {
        track(this.#inViewSections, entries);
        this.#pickCurrent();
      },
      { root: document },
    );
    this.#sectionObserver = new IntersectionObserver(
      (entries) => {
        track(this.#visibleSections, entries);
        this.#pickCurrent();
      },
      { root: document, rootMargin: READING_AREA },
    );
    for (const section of sections) {
      this.#viewObserver.observe(section);
      this.#sectionObserver.observe(section);
    }
  }

  #stopSpy(): void {
    this.#sectionObserver?.disconnect();
    this.#sectionObserver = null;
    this.#viewObserver?.disconnect();
    this.#viewObserver = null;
    clearTimeout(this.#scrollTimer);
    this.#sections = [];
    this.#visibleSections.clear();
    this.#inViewSections.clear();
    this.#currentSection = null;
    this.#heldSection = null;
  }

  // The last section in the page that crosses the reading area is the one
  // being read: its top passed the line most recently. Railnav took the
  // first, which is the one already scrolled away. When none crosses it,
  // the current one stays, so a gap between sections keeps the last link.
  // At the end of the page a short last section can never reach the
  // reading area, so there the last section in view wins. Above the first
  // section, in a hero for example, the reader is in none of them and no
  // link is current.
  #pickCurrent(): void {
    const inBand = this.#sections.filter((section) => this.#visibleSections.has(section));
    const inView = isAtPageEnd() ? this.#sections.filter((section) => this.#inViewSections.has(section)) : [];
    const next = this.#heldSection ?? inView[inView.length - 1] ?? inBand[inBand.length - 1];
    if (!next) {
      if (this.#currentSection && isAboveAll(this.#sections)) {
        this.#currentSection = null;
        this.#shouldAnnounceNoCurrent = true;
        this.update();
      }
      return;
    }
    if (next === this.#currentSection) return;

    this.#currentSection = next;
    this.update();
    const link = [...this.#markedLinks][0] ?? null;
    if (link && !this.#isFolded) revealInList(link);
    this.emit<NavCurrentChangeDetail>('artui-current-change', { link });
  }

  #markCurrent(links: HTMLAnchorElement[]): void {
    const current = this.#currentSection;
    const next = new Set(
      links.filter(
        (link) =>
          current !== null &&
          getSection(link) === current &&
          (!link.hasAttribute('aria-current') || this.#markedLinks.has(link)),
      ),
    );
    for (const link of this.#markedLinks) {
      if (!next.has(link) && link.getAttribute('aria-current') === 'location') link.removeAttribute('aria-current');
    }
    for (const link of next) setAttribute(link, 'aria-current', 'location');
    this.#markedLinks = next;
  }

  #getSpyMisuse(nav: HTMLElement): Problem | null {
    if (!this.hasAttribute('spy') || getSectionLinks(nav).length > 0) return null;
    return {
      message:
        'spy marks the link to the section in view, but no link points at a section of this page. Link to one with href="#section-id", or remove spy.',
    };
  }

}

defineElement('artui-nav', ArtuiNavElement);

function getNav(host: HTMLElement): HTMLElement | null {
  return host.querySelector(':scope > nav');
}

function getPanel(nav: HTMLElement, toggle: HTMLButtonElement): HTMLElement | null {
  const id = toggle.getAttribute('commandfor');
  if (!id) return null;
  const panel = (nav.getRootNode() as Document | ShadowRoot).getElementById(id);
  return panel && nav.contains(panel) && panel !== toggle ? panel : null;
}

function isDisplayed(element: Element): boolean {
  return getComputedStyle(element).display !== 'none';
}

function isFocusLost(active: Element | null): boolean {
  return active === null || active === document.body || active === document.documentElement;
}

function track(sections: Set<Element>, entries: IntersectionObserverEntry[]): void {
  for (const entry of entries) {
    if (entry.isIntersecting) sections.add(entry.target);
    else sections.delete(entry.target);
  }
}

// True when every section starts below the reading area: the reader has not
// reached the first one yet.
function isAboveAll(sections: Element[]): boolean {
  const readingLine = window.innerHeight * READING_LINE;
  return sections.every((section) => section.getBoundingClientRect().top > readingLine);
}

// Only a page that scrolls has an end: on one that fits the viewport, every
// section is in view and the reading area decides.
function isAtPageEnd(): boolean {
  const height = document.documentElement.scrollHeight;
  return height > window.innerHeight + 1 && window.scrollY + window.innerHeight >= height - 1;
}

/** Links to a section of this page: same path and query, with a hash. Framework links render as `/#about`. */
function getSectionLinks(nav: HTMLElement): HTMLAnchorElement[] {
  return [...nav.querySelectorAll<HTMLAnchorElement>('a[href]')].filter(
    (link) =>
      link.hash.length > 1 &&
      link.origin === location.origin &&
      link.pathname === location.pathname &&
      link.search === location.search,
  );
}

function getSection(link: HTMLAnchorElement): Element | null {
  const raw = link.hash.slice(1);
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // A malformed escape: the browser looks the raw id up too.
  }
  return link.ownerDocument.getElementById(id);
}

/** The linked sections, each once, in page order. */
function getSections(links: HTMLAnchorElement[]): Element[] {
  const sections = new Set(links.flatMap((link) => getSection(link) ?? []));
  return [...sections].sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
}

// Scrolls only the list, never the page: scrollIntoView would pull a nav
// that is not sticky back into view on every new section.
function revealInList(item: HTMLElement): void {
  const list = findHorizontalScroller(item);
  if (!list) return;
  const box = list.getBoundingClientRect();
  const spot = item.getBoundingClientRect();
  if (spot.left >= box.left && spot.right <= box.right) return;
  const isReduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  list.scrollBy({
    left: spot.left - box.left - (box.width - spot.width) / 2,
    behavior: isReduced ? 'instant' : 'smooth',
  });
}

function findHorizontalScroller(item: HTMLElement): HTMLElement | null {
  for (let element = item.parentElement; element; element = element.parentElement) {
    if (element.scrollWidth > element.clientWidth) return element;
    if (element.localName === 'nav') return null;
  }
  return null;
}

function getNameMisuse(nav: HTMLElement): Problem | null {
  const problem = getNameProblem(nav, { subject: 'The <nav>' });
  if (problem) return problem;
  const name = getAccessibleName(nav);
  if (!(NAV_ROLE_NAMES as readonly string[]).includes(name.toLowerCase())) return null;
  return {
    message: `The <nav> is named "${name}", which screen readers already say as its role. Name it for what it holds, such as "Main" or "On this page".`,
  };
}

// A --toggle button aimed at the element holding every link is a misplaced
// fold toggle. One aimed at a sub-list belongs to another component.
function findStrayToggle(host: HTMLElement, nav: HTMLElement): HTMLButtonElement | null {
  const links = [...nav.querySelectorAll('a[href]')];
  const root = host.getRootNode() as Document | ShadowRoot;
  const buttons = host.querySelectorAll<HTMLButtonElement>(`button[command="${TOGGLE_COMMAND}"]`);
  for (const button of buttons) {
    const id = button.getAttribute('commandfor');
    const target = id ? root.getElementById(id) : null;
    if (target && !target.contains(button) && links.every((link) => target.contains(link))) return button;
  }
  return null;
}

// Two landmarks with one name are two "Main navigation"s in a screen
// reader's landmark list. A warning, not an error: the page may be
// mid-render, and the other nav is not this element's to fix.
function getDuplicateNameMisuse(host: HTMLElement, nav: HTMLElement): Problem | null {
  const name = getAccessibleName(nav);
  const root = host.getRootNode() as Document | ShadowRoot;
  const isDuplicate = [...root.querySelectorAll('nav')].some(
    (other) => other !== nav && getAccessibleName(other).toLowerCase() === name.toLowerCase(),
  );
  if (!isDuplicate) return null;
  return {
    message: `Another navigation on this page is also named "${name}". Give each <nav> its own name, so screen reader users can tell them apart.`,
  };
}

function getLinksMisuse(nav: HTMLElement): Problem | null {
  if (nav.querySelector('a[href]')) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: 'The <nav> has no links. Put the places it leads to inside it, as <a href> elements.',
  };
}

function getToggleMisuse(host: HTMLElement, nav: HTMLElement): Problem | null {
  const toggle = nav.querySelector<HTMLButtonElement>(TOGGLE);
  if (!toggle) {
    const stray = findStrayToggle(host, nav);
    if (!stray) return null;
    if (!nav.contains(stray)) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message:
          'The toggle sits outside the <nav>. Put it directly inside the <nav>, right before the links, so the landmark still holds the toggle when the links are folded away.',
      };
    }
    return {
      message: `The toggle sits inside a <${stray.parentElement?.localName}>, so the nav does not find it and never folds the links. Make it a direct child of the <nav>, right before the element that holds the links.`,
    };
  }
  if (toggle.getAttribute('type') !== 'button') {
    return { message: 'The toggle has no type="button". Add it, so the toggle cannot submit a form.' };
  }

  const nameProblem = getNameProblem(toggle, { subject: 'The toggle', source: 'text', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;

  const commandFor = toggle.getAttribute('commandfor');
  const panel = getPanel(nav, toggle);
  if (!panel) {
    const current = commandFor === null ? 'no commandfor' : `commandfor="${commandFor}"`;
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The toggle has ${current}, but no element in the <nav> has that id. Set commandfor to the id of the element that holds the links.`,
    };
  }
  if (toggle.nextElementSibling !== panel) {
    return {
      wcag: WCAG_FOCUS_ORDER,
      message:
        'The links do not come right after the toggle. Put the toggle right before the element that holds them, so Tab moves from the toggle into the opened links.',
    };
  }
  return null;
}
