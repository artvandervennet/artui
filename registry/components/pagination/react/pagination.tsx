import { createElement, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import {
  DEFAULT_JUMP_LABEL,
  DEFAULT_PAGE_LABEL,
  fillPagePattern,
  getItemDrops,
  getPageItems,
  toDropAttributes,
} from '../pagination-pages';

import '../pagination-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ItemDrop } from '../pagination-pages';
import type { PAGINATION_ROLE_NAMES, PaginationPageChangeDetail } from '../pagination-element';

/** A name that says something: not empty, not a placeholder, not the landmark's role. */
export type PaginationLabel<L extends string> = L extends (typeof PAGINATION_ROLE_NAMES)[number]
  ? never
  : AccessibleText<L>;

/** A pattern with `{page}` in it, such as "Page {page}". A string from a translation function passes; a literal without `{page}` does not. */
export type PagePattern<P extends string> = string extends P ? string : P extends `${string}{page}${string}` ? P : never;

type PaginationNameProps<L extends string> =
  | { 'aria-label': PaginationLabel<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

// Links when every page has a URL, buttons when the list updates in place:
// exactly one of the two.
type PaginationModeProps =
  | {
      /** The URL of a page. Renders links, which work without script. A page typed after pressing "…" goes to its URL. */
      getHref: (page: number) => string;
      onPageChange?: never;
      results?: never;
    }
  | {
      getHref?: never;
      /** Runs with the page pressed, or typed after pressing "…". Renders buttons; set `page` to it. */
      onPageChange: (page: number) => void;
      /** Id of the element focused once the results change, such as their heading. */
      results?: string;
    };

export type PaginationProps<
  L extends string = string,
  P extends string = string,
  V extends string = string,
  N extends string = string,
  J extends string = string,
> =
  PaginationNameProps<L> &
    PaginationModeProps & {
      /** The page shown, from 1. */
      page: number;
      /** How many pages there are. */
      pageCount: number;
      /** Pages shown on each side of the current one. */
      siblingCount?: number;
      /** Pages shown at the start and at the end. */
      boundaryCount?: number;
      /** Name of the Previous icon. Default "Previous page". */
      previousLabel?: AccessibleText<V>;
      /** Name of the Next icon. Default "Next page". */
      nextLabel?: AccessibleText<N>;
      /** Name of each page, with `{page}` for its number. */
      pageLabel?: PagePattern<P>;
      /** Name of each "…" button and of the field it opens. Default "Go to page". */
      jumpLabel?: AccessibleText<J>;
      /** Class on the `<artui-pagination>` host. */
      className?: string;
    };

/**
 * React layer for `<artui-pagination>`. It works out which pages to show and
 * renders the `<nav>`, the list and its links or buttons, so the server
 * HTML holds working links before hydration. The element's rules become
 * compile errors: the nav needs a name, and exactly one of `getHref` (links)
 * or `onPageChange` (buttons). Each "…" is a button that opens a field for
 * the page to go to.
 *
 * @example
 * <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={(page) => `?page=${page}`} />
 */
export function Pagination<
  const L extends string,
  const P extends string = string,
  const V extends string = string,
  const N extends string = string,
  const J extends string = string,
>(props: PaginationProps<L, P, V, N, J>): ReactElement {
  const {
    page,
    pageCount,
    siblingCount = 1,
    boundaryCount = 1,
    previousLabel = 'Previous page',
    nextLabel = 'Next page',
    pageLabel,
    jumpLabel = DEFAULT_JUMP_LABEL,
    className,
    ...rest
  } = props;
  const {
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    getHref,
    onPageChange,
    results,
  } = rest as {
    'aria-label'?: string;
    'aria-labelledby'?: string;
    getHref?: (page: number) => string;
    onPageChange?: (page: number) => void;
    results?: string;
  };
  const hostRef = useRef<HTMLElement>(null);

  // A nested element's events bubble through this host too. With links the
  // event comes from a typed page only, and the element has no URL for it.
  useElementEvent<CustomEvent<PaginationPageChangeDetail>>(hostRef, 'artui-page-change', (event) => {
    if (event.target !== hostRef.current) return;
    if (getHref) window.location.assign(getHref(event.detail.page));
    else onPageChange?.(event.detail.page);
  });

  const items = getPageItems({ page, pageCount, siblingCount, boundaryCount });
  const currentIndex = items.indexOf(page);
  const drops = getItemDrops(items, page, pageCount);

  // Previous and Next sit outside the list, so the CSS keeps them at the two
  // ends of the one row, and they always take their place. At
  // the ends, links give way to an empty span: a link cannot be disabled.
  // Buttons stay, marked aria-disabled, so a press on Next that reaches the
  // last page does not take the focused button away. Both are icons drawn in
  // CSS, named by aria-label.
  function renderStep(target: number, name: string, rel: 'prev' | 'next'): ReactNode {
    const isOutside = target < 1 || target > pageCount;
    if (getHref) {
      return isOutside ? <span aria-hidden="true" /> : <a href={getHref(target)} rel={rel} aria-label={name} />;
    }
    return <button type="button" aria-label={name} aria-disabled={isOutside || undefined} />;
  }

  // Rendered here, not added by the element, so the server HTML and the
  // element agree. The element opens the field.
  function renderJump(): ReactNode {
    return (
      <button type="button" data-jump="" aria-label={jumpLabel}>
        …
      </button>
    );
  }

  function renderPage(number: number, index: number): ReactNode {
    const isCurrent = number === page;
    const name = fillPagePattern(pageLabel ?? DEFAULT_PAGE_LABEL, number, pageCount);
    const controlProps = { 'aria-label': name, 'aria-current': isCurrent ? ('page' as const) : undefined };
    const drop = drops[index] as ItemDrop;
    return (
      <li key={number} data-page={number} {...toDropAttributes(drop)}>
        {getHref ? (
          <a href={getHref(number)} {...controlProps}>
            {number}
          </a>
        ) : (
          <button type="button" {...controlProps}>
            {number}
          </button>
        )}
        {/* In a compact row this page shows "…" for the hidden pages beside it. */}
        {drop.isGapMark && renderJump()}
      </li>
    );
  }

  return createElement(
    'artui-pagination',
    {
      ref: hostRef,
      // How much of the row fits depends on the browser's layout, so the
      // element writes data-fit on the host before hydration.
      suppressHydrationWarning: true,
      className,
      'page-count': pageCount,
      'data-digits': String(pageCount).length,
      'page-label': pageLabel,
      'jump-label': props.jumpLabel,
      results,
    },
    <nav aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      {renderStep(page - 1, previousLabel, 'prev')}
      <ul>
        {items.map((item, index) =>
          item === 'gap' ? (
            <li key={index < currentIndex ? 'gap-before' : 'gap-after'} {...toDropAttributes(drops[index] as ItemDrop)}>
              {renderJump()}
            </li>
          ) : (
            renderPage(item, index)
          ),
        )}
      </ul>
      {renderStep(page + 1, nextLabel, 'next')}
    </nav>,
  );
}
