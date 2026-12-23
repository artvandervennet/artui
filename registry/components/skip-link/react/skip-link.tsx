import { createElement } from 'react';

import '../skip-link-element';

import type { ReactElement } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { SKIP_LINK_VAGUE_TEXTS } from '../skip-link-element';

/** A fragment of this page: `#` and an id. */
export type SkipLinkHref<H extends string> = H extends '#' ? never : H & `#${string}`;

/** A text that says where the link leads: not empty, not "Skip". */
export type SkipLinkText<T extends string> = T extends (typeof SKIP_LINK_VAGUE_TEXTS)[number] ? never : AccessibleText<T>;

export type SkipLinkProps<H extends string = `#${string}`, T extends string = string> = {
  /** `#` and the id of the element where the main content starts. */
  href: SkipLinkHref<H>;
  /** Where the link leads, such as "Skip to main content". */
  children: SkipLinkText<T>;
  /** Class on the `<a>`. */
  className?: string;
};

/**
 * React layer for `<artui-skip-link>`. It renders the element and its link,
 * so the server HTML holds a working in-page link, and turns the element's
 * rules into compile errors: `href` is a fragment of this page and the text
 * says where it leads. Render it first in the page, before the header.
 *
 *   <SkipLink href="#main">Skip to main content</SkipLink>
 */
export function SkipLink<const H extends string, const T extends string>({
  href,
  children,
  className,
}: SkipLinkProps<H, T>): ReactElement {
  return createElement(
    'artui-skip-link',
    null,
    <a href={href} className={className}>
      {children}
    </a>,
  );
}
