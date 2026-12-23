import { createContext, createElement } from 'react';

import { useRequiredContext } from '../../../lib/use-required-context';

import '../breadcrumb-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { BREADCRUMB_ROLE_NAMES } from '../breadcrumb-element';

/** A name that says something: not empty, not a placeholder, not the landmark's role. */
export type BreadcrumbLabel<L extends string> = L extends (typeof BREADCRUMB_ROLE_NAMES)[number]
  ? never
  : AccessibleText<L>;

type BreadcrumbNameProps<L extends string> =
  | { 'aria-label': BreadcrumbLabel<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type BreadcrumbProps<L extends string = string> = BreadcrumbNameProps<L> & {
  /** Breadcrumb.Item elements, from the home page to this one. */
  children: ReactNode;
  /** On a narrow screen, shows only the link to the parent page. */
  collapse?: boolean;
  /** Class on the `<artui-breadcrumb>` host. */
  className?: string;
};

export type BreadcrumbItemProps<T extends string = string> = {
  /** The address of the step's page. */
  href: string;
  /** The page's name: the link text. */
  children: AccessibleText<T>;
  /** The page the reader is on: the last item. Left out everywhere, the element marks the last item. */
  current?: boolean;
  /** Class on the `<li>`. */
  className?: string;
  /** Set current instead. JSX skips the excess-property check for hyphenated names, so it is refused by name. */
  'aria-current'?: never;
};

const BreadcrumbContext = createContext<true | null>(null);

/**
 * React layer for `<artui-breadcrumb>`. It renders the `<nav>`, the `<ol>`
 * and the links, so the server HTML holds the whole trail, and turns the
 * element's rules into compile errors: the nav needs a name, which may not be
 * empty or "Navigation", and every item is a link with text.
 *
 * @example
 * <Breadcrumb aria-label="Breadcrumb">
 *   <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
 *   <Breadcrumb.Item href="/guides">Guides</Breadcrumb.Item>
 *   <Breadcrumb.Item href="/guides/paint" current>Paint</Breadcrumb.Item>
 * </Breadcrumb>
 */
export const Breadcrumb = Object.assign(BreadcrumbRoot, { Item: BreadcrumbItem });

function BreadcrumbRoot<const L extends string>(props: BreadcrumbProps<L>): ReactElement {
  const { children, collapse = false, className, ...nameProps } = props;
  const { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy } = nameProps as {
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };
  return createElement(
    'artui-breadcrumb',
    { className, collapse: collapse ? '' : undefined },
    <nav aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      <ol>
        <BreadcrumbContext.Provider value>{children}</BreadcrumbContext.Provider>
      </ol>
    </nav>,
  );
}

// The element marks the last link aria-current="page" when no item is
// current, often before hydration: suppressHydrationWarning keeps React from
// calling that a mismatch. React never writes aria-current back while the
// prop stays unset, so the mark survives re-renders.
function BreadcrumbItem<const T extends string>({ href, children, current = false, className }: BreadcrumbItemProps<T>): ReactElement {
  useRequiredContext(BreadcrumbContext, '[artui] <Breadcrumb.Item> must be rendered inside <Breadcrumb>.');
  return (
    <li className={className}>
      <a href={href} aria-current={current ? 'page' : undefined} suppressHydrationWarning>
        {children}
      </a>
    </li>
  );
}
