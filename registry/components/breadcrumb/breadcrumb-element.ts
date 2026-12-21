import { getAccessibleName, getNameProblem } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { setAttribute } from '../../lib/dom';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './breadcrumb.css';

import type { Problem } from '../../lib/dev-report';

/** Names screen readers already announce as the landmark's role. The layers reject them at compile time. */
export const BREADCRUMB_ROLE_NAMES = ['nav', 'Nav', 'NAV', 'navigation', 'Navigation', 'NAVIGATION'] as const;

/**
 * `<artui-breadcrumb>` around a named `<nav>` holding an `<ol>` of links,
 * the last one to the current page:
 *
 * ```html
 * <artui-breadcrumb>
 *   <nav aria-label="Breadcrumb">
 *     <ol>
 *       <li><a href="/">Home</a></li>
 *       <li><a href="/guides">Guides</a></li>
 *       <li><a href="/guides/paint" aria-current="page">Paint</a></li>
 *     </ol>
 *   </nav>
 * </artui-breadcrumb>
 * ```
 *
 * The CSS draws the separators, which screen readers never read, and with
 * `collapse` shows only the link to the parent page on narrow screens. The
 * script gives the last link `aria-current="page"` when no link has one, and
 * in development reports markup that breaks the trail.
 */
export class ArtuiBreadcrumbElement extends ArtuiElement {
  /** The link this element marked, so a mark the author wrote is never touched. */
  #markedLink: HTMLAnchorElement | null = null;

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#markedLink = null;
  }

  protected sync(): void {
    const links = getLinks(this);
    const authorMarked = links.filter((link) => link !== this.#markedLink && isMarked(link));
    const next = authorMarked.length === 0 ? (links[links.length - 1] ?? null) : null;
    if (this.#markedLink && this.#markedLink !== next) this.#markedLink.removeAttribute('aria-current');
    if (next) setAttribute(next, 'aria-current', 'page');
    this.#markedLink = next;
  }

  protected override validate(): Problem | null {
    const nav = this.querySelector<HTMLElement>(':scope > nav');
    if (!nav) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: 'Put a <nav> directly inside <artui-breadcrumb>, holding an <ol> of links.',
      };
    }
    const list = nav.querySelector<HTMLOListElement>(':scope > ol');
    return getNameMisuse(nav) ?? (list ? getItemsMisuse(list) : getListMisuse(nav));
  }
}

defineElement('artui-breadcrumb', ArtuiBreadcrumbElement);

/** The link of each item, in order. */
function getLinks(host: HTMLElement): HTMLAnchorElement[] {
  return [...host.querySelectorAll<HTMLAnchorElement>(':scope > nav > ol > li > a[href]')];
}

function isMarked(link: Element): boolean {
  const value = link.getAttribute('aria-current');
  return value !== null && value !== 'false';
}

function getNameMisuse(nav: HTMLElement): Problem | null {
  const problem = getNameProblem(nav, { subject: 'The <nav>' });
  if (problem) return problem;
  const name = getAccessibleName(nav);
  if (!(BREADCRUMB_ROLE_NAMES as readonly string[]).includes(name.toLowerCase())) return null;
  return {
    message: `The <nav> is named "${name}", which screen readers already say as its role. Name it for what it holds, such as "Breadcrumb".`,
  };
}

function getListMisuse(nav: HTMLElement): Problem {
  const other = nav.firstElementChild?.localName;
  const found = other ? `a <${other}>` : 'no list';
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `The <nav> holds ${found}. Put the items in an <ol> directly inside the <nav>: the order of a trail is its meaning.`,
  };
}

function getItemsMisuse(list: HTMLOListElement): Problem | null {
  for (const node of list.childNodes) {
    const problem = getStrayMisuse(node);
    if (problem) return problem;
  }
  const items = [...list.children] as HTMLLIElement[];
  for (const item of items) {
    const problem = getItemMisuse(item);
    if (problem) return problem;
  }
  if (items.length < 2) {
    return {
      message:
        'The trail has one item. A breadcrumb leads from the home page to this one, so it has at least two; leave it out on the home page.',
    };
  }
  return getCurrentMisuse(items.map((item) => item.querySelector(':scope > a') as HTMLAnchorElement));
}

// Text or an element straight in the <ol>, between the items: almost always a
// separator someone typed.
function getStrayMisuse(node: ChildNode): Problem | null {
  if (node.nodeType === Node.ELEMENT_NODE && (node as Element).localName === 'li') return null;
  if (node.nodeType === Node.COMMENT_NODE) return null;
  const text = node.textContent?.trim() ?? '';
  if (node.nodeType === Node.TEXT_NODE && text === '') return null;
  return getSeparatorProblem(text);
}

function getItemMisuse(item: HTMLLIElement): Problem | null {
  const link = item.querySelector<HTMLAnchorElement>(':scope > a');
  if (!link) {
    if (item.querySelector('button')) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: 'An item holds a <button>. Every step of a trail leads to a page: make it an <a href>.',
      };
    }
    const text = item.textContent?.trim() ?? '';
    if (isSeparator(text)) return getSeparatorProblem(text);
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The item "${text}" is not a link. Put an <a href> directly inside every <li>, the current page too.`,
    };
  }
  if (!link.hasAttribute('href')) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The link "${link.textContent?.trim()}" has no href, so it is not a link. Give it the address of its page.`,
    };
  }
  const extra = [...item.childNodes].filter((node) => node !== link && !isIgnorable(node));
  if (extra.length > 0) return getSeparatorProblem(extra.map((node) => node.textContent ?? '').join('').trim());
  return getNameProblem(link, { subject: `The link to ${link.getAttribute('href')}`, source: 'text' });
}

function getCurrentMisuse(links: HTMLAnchorElement[]): Problem | null {
  const marked = links.filter(isMarked);
  if (marked.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `${marked.length} links have aria-current. A trail has one current page, the last item: remove it from the others.`,
    };
  }
  const current = marked[0];
  if (!current) return null;
  if (current !== links[links.length - 1]) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `"${current.textContent?.trim()}" has aria-current, but it is not the last item. The current page is the last step of the trail: end the trail there.`,
    };
  }
  const value = current.getAttribute('aria-current');
  if (value === 'page') return null;
  return {
    wcag: WCAG_NAME_ROLE_VALUE,
    message: `The last link has aria-current="${value}". Write aria-current="page": it is the page the reader is on.`,
  };
}

function isIgnorable(node: Node): boolean {
  return node.nodeType === Node.COMMENT_NODE || (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === '');
}

// Characters sites draw between the steps of a trail.
function isSeparator(text: string): boolean {
  return text !== '' && /^[\s/\\|>›»→⟩❯〉·•:~–—-]+$/u.test(text);
}

function getSeparatorProblem(text: string): Problem {
  const what = text === '' ? 'Something' : `"${text}"`;
  const hint = isSeparator(text) || text === '' ? ' The CSS draws the separators, so screen readers never read them.' : '';
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message: `${what} sits next to the links. Every <li> holds its link and nothing else; leave out separators and icons.${hint}`,
  };
}
