import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { isDev, reportWarning } from '../../lib/dev-report';

import './skip-link.css';

import type { Problem } from '../../lib/dev-report';

/** Link texts that do not say where the link leads. The layers reject them at compile time. */
export const SKIP_LINK_VAGUE_TEXTS = [
  'Skip',
  'skip',
  'SKIP',
  'Skip link',
  'skip link',
  'Skip Link',
  'Click here',
  'click here',
  'Here',
  'here',
  'Link',
  'link',
] as const;

// NOTE: not in lib/wcag.ts yet.
const WCAG_BYPASS_BLOCKS = '2.4.1';

const FOCUSABLE =
  'a[href], area[href], button, input:not([type="hidden"]), select, textarea, iframe, summary, audio[controls], video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/**
 * `<artui-skip-link>` around one in-page link, the first thing in `<body>`:
 *
 * ```html
 * <body>
 *   <artui-skip-link><a href="#main">Skip to main content</a></artui-skip-link>
 *   <header>…</header>
 *   <main id="main">…</main>
 * </body>
 * ```
 *
 * The CSS hides the link until it has focus. Without script it is a plain
 * in-page link: browsers scroll to the target and Tab goes on from there.
 * The script makes focus land on the target too, which browsers only do for
 * an element that can take focus; otherwise focus drops to the page body: it gives the target `tabindex="-1"` for
 * the move and takes it back when focus leaves. In development it reports a
 * target that does not exist, a text that does not say where the link
 * leads, and warns when Tab reaches something else first.
 */
export class ArtuiSkipLinkElement extends ArtuiElement {
  // The link and its CSS do the work; there is nothing to keep in step.
  protected sync(): void {}

  protected override validate(): Problem | null {
    const problem = getMisuse(this);
    if (isDev()) reportWarning(this, problem ? null : getOrderMisuse(this));
    return problem;
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    // The checks look at the whole page, which this element does not watch.
    // By the time someone reaches the link, the page is there.
    this.addEventListener('focusin', () => this.update(), { signal });
    window.addEventListener('load', () => this.requestUpdate(), { once: true, signal });
  }

  #handleClick(event: MouseEvent): void {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || link.parentElement !== this) return;
    const target = getTarget(link);
    if (target && !isFocusable(target)) lendTabindex(target);
  }
}

defineElement('artui-skip-link', ArtuiSkipLinkElement);

// Browsers focus the target of an in-page link as they follow it, but only
// one that can take focus; otherwise focus drops to the page body, where
// screen readers and magnifiers do not follow the scroll. The tabindex is
// taken back afterwards, so a click inside the target later does not start
// Tab from the target's edge.
function lendTabindex(target: HTMLElement): void {
  target.setAttribute('tabindex', '-1');
  const stop = new AbortController();
  const giveBack = (): void => {
    stop.abort();
    if (target.getAttribute('tabindex') === '-1') target.removeAttribute('tabindex');
  };
  target.addEventListener('blur', giveBack, { signal: stop.signal });
  // A router that stops the navigation also stops the focus: nothing will blur.
  setTimeout(() => {
    if (document.activeElement !== target) giveBack();
  });
}

function getTarget(link: HTMLAnchorElement): HTMLElement | null {
  const raw = (link.getAttribute('href') ?? '').slice(1);
  let id = raw;
  try {
    id = decodeURIComponent(raw);
  } catch {
    // A malformed escape: the browser looks the raw id up too.
  }
  return id ? link.ownerDocument.getElementById(id) : null;
}

function isFocusable(element: HTMLElement): boolean {
  return element.hasAttribute('tabindex') || element.matches(FOCUSABLE);
}

function getMisuse(host: HTMLElement): Problem | null {
  const links = host.querySelectorAll<HTMLAnchorElement>(':scope > a');
  const link = links[0];
  if (!link) {
    return {
      wcag: WCAG_BYPASS_BLOCKS,
      message: 'Put one <a href="#main"> directly inside <artui-skip-link>, pointing at the main content.',
    };
  }
  if (links.length > 1) {
    return {
      message:
        'It wraps one link. Give each skip link its own <artui-skip-link>, one after the other at the start of <body>.',
    };
  }
  const href = link.getAttribute('href') ?? '';
  if (!href.startsWith('#') || href.length < 2) {
    return {
      wcag: WCAG_BYPASS_BLOCKS,
      message: `The link has href="${href}". A skip link leads to a part of this page: write href="#" and the id of that part, such as href="#main".`,
    };
  }
  if (!getTarget(link)) {
    return {
      wcag: WCAG_BYPASS_BLOCKS,
      message: `The link points at ${href}, but no element on the page has that id. Put the id on the element where the main content starts, such as <main>.`,
    };
  }
  const nameProblem = getNameProblem(link, { subject: 'The skip link', source: 'text', shouldRejectConflicts: true });
  if (nameProblem) return nameProblem;
  const name = getAccessibleName(link, 'text');
  if (!SKIP_LINK_VAGUE_TEXTS.some((text) => text.toLowerCase() === name.toLowerCase())) return null;
  return {
    wcag: WCAG_BYPASS_BLOCKS,
    message: `The skip link says "${name}", which does not say where it leads. Name the place, such as "Skip to main content".`,
  };
}

// A warning, not a reported problem: what comes before the link is the
// page's, not this element's, and may still be rendering.
function getOrderMisuse(host: HTMLElement): Problem | null {
  const link = host.querySelector<HTMLAnchorElement>(':scope > a');
  if (!link) return null;
  const skipLinks = [...document.querySelectorAll('artui-skip-link > a')];
  const order = getTabOrder(host.ownerDocument);
  const index = order.indexOf(link);
  if (index === -1) {
    return {
      wcag: WCAG_BYPASS_BLOCKS,
      message: 'Tab never reaches the skip link. Leave out tabindex="-1", hidden and inert, so it is the first thing Tab reaches.',
    };
  }
  const first = order.slice(0, index).find((element) => !skipLinks.includes(element));
  if (!first) return null;
  return {
    wcag: WCAG_BYPASS_BLOCKS,
    message: `Tab reaches ${describe(first)} before the skip link. Put <artui-skip-link> first in <body>, so keyboard users can skip everything else.`,
  };
}

/** Elements in the order Tab reaches them: positive tabindex first, then the page's order. */
function getTabOrder(root: Document): HTMLElement[] {
  const tabbable = [...root.querySelectorAll<HTMLElement>(FOCUSABLE)].filter(isTabbable);
  const positive = tabbable.filter((element) => element.tabIndex > 0).sort((a, b) => a.tabIndex - b.tabIndex);
  return [...positive, ...tabbable.filter((element) => element.tabIndex === 0)];
}

function isTabbable(element: HTMLElement): boolean {
  return (
    element.tabIndex >= 0 &&
    !element.matches(':disabled') &&
    element.closest('[inert]') === null &&
    element.checkVisibility({ visibilityProperty: true })
  );
}

function describe(element: HTMLElement): string {
  const text = getAccessibleName(element, 'text');
  return text ? `the <${element.localName}> "${text.slice(0, 40)}"` : `a <${element.localName}>`;
}
