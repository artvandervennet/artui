import { createContext, createElement, useEffect, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import '../nav-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { NAV_ROLE_NAMES, NavCurrentChangeDetail, NavOpenChangeDetail } from '../nav-element';

/** A name that says something: not empty, not a placeholder, not the landmark's role. */
export type NavLabel<L extends string> = L extends (typeof NAV_ROLE_NAMES)[number] ? never : AccessibleText<L>;

type NavNameProps<L extends string> =
  | { 'aria-label': NavLabel<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type NavProps<L extends string = string> = NavNameProps<L> & {
  /** The toggle, the links and anything else the <nav> holds. */
  children: ReactNode;
  /** Marks the link to the section in view with aria-current="location". */
  spy?: boolean;
  /** Runs when the folded menu opens or closes. */
  onOpenChange?: (open: boolean) => void;
  /** Runs when spy finds a new current link. */
  onCurrentChange?: (link: HTMLAnchorElement | null) => void;
  /** Class on the `<artui-nav>` host. */
  className?: string;
};

type ToggleNameProps =
  | { children?: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { children?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { children?: never; 'aria-label'?: never; 'aria-labelledby': string };

export type NavToggleProps = ToggleNameProps & {
  className?: string;
};

export type NavLinksProps = {
  /** Nav.Item elements. */
  children: ReactNode;
  className?: string;
};

export type NavItemProps = {
  children: ReactNode;
  /** An action that stands at the end of the row when wide and folds into the menu when narrow. Pressing it closes the menu. */
  fold?: boolean;
  className?: string;
};

interface NavContextValue {
  linksId: string;
}

const NavContext = createContext<NavContextValue | null>(null);

/**
 * React layer for `<artui-nav>`. It renders the `<nav>`, the toggle and the
 * list, so the server HTML holds working links before hydration, and turns
 * the element's rules into compile errors: the nav needs a name, which may
 * not be empty or "Navigation", and the toggle needs one name source.
 *
 * @example
 * <Nav aria-label="Main" spy>
 *   <Nav.Toggle />
 *   <Nav.Links>
 *     <Nav.Item><a href="#about">About</a></Nav.Item>
 *     <Nav.Item fold><button type="button" onClick={logOut}>Log out</button></Nav.Item>
 *   </Nav.Links>
 * </Nav>
 */
export const Nav = Object.assign(NavRoot, {
  Toggle: NavToggle,
  Links: NavLinks,
  Item: NavItem,
});

function NavRoot<const L extends string>(props: NavProps<L>): ReactElement {
  const { children, spy = false, onOpenChange, onCurrentChange, className, ...nameProps } = props;
  const { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy } = nameProps as {
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };
  const hostRef = useRef<HTMLElement>(null);
  const id = useId();

  // A nested element's events bubble through this host too.
  useElementEvent<CustomEvent<NavOpenChangeDetail>>(hostRef, 'artui-open-change', (event) => {
    if (event.target === hostRef.current) onOpenChange?.(event.detail.open);
  });
  useElementEvent<CustomEvent<NavCurrentChangeDetail>>(hostRef, 'artui-current-change', (event) => {
    if (event.target === hostRef.current) onCurrentChange?.(event.detail.link);
  });

  // The element marks a link as soon as it spies, and the first sections are
  // often in view before React hydrates: the app's own links would then
  // differ from the server HTML. So spy is switched on after hydration.
  useEffect(() => {
    hostRef.current?.toggleAttribute('spy', spy);
  }, [spy]);

  // suppressHydrationWarning here and on the list: whether the links are
  // folded depends on the browser's layout, so the element writes
  // data-folded and inert after the server rendered the HTML, before hydration.
  return createElement(
    'artui-nav',
    { ref: hostRef, className, suppressHydrationWarning: true },
    <nav aria-label={ariaLabel} aria-labelledby={ariaLabelledBy}>
      <NavContext.Provider value={{ linksId: `${id}links` }}>{children}</NavContext.Provider>
    </nav>,
  );
}

// aria-expanded is rendered closed and then owned by the element: React
// writes it again only when this value changes, and it never does. A menu
// opened before hydration differs from the server HTML, hence the
// suppressHydrationWarning.
function NavToggle({ className, children, ...nameProps }: NavToggleProps): ReactElement {
  const { linksId } = useNav('Toggle');
  const hasAriaName = 'aria-label' in nameProps || 'aria-labelledby' in nameProps;
  return (
    <button
      suppressHydrationWarning
      type="button"
      {...getToggleAttributes(linksId)}
      aria-controls={linksId}
      aria-expanded={false}
      className={className}
      {...nameProps}
    >
      {hasAriaName ? null : (children ?? 'Menu')}
    </button>
  );
}

function NavLinks({ children, className }: NavLinksProps): ReactElement {
  const { linksId } = useNav('Links');
  return (
    <ul id={linksId} className={className} suppressHydrationWarning>
      {children}
    </ul>
  );
}

function NavItem({ children, fold = false, className }: NavItemProps): ReactElement {
  useNav('Item');
  return (
    <li data-fold={fold ? '' : undefined} className={className}>
      {children}
    </li>
  );
}

function useNav(componentName: string): NavContextValue {
  return useRequiredContext(NavContext, `[artui] <Nav.${componentName}> must be rendered inside <Nav>.`);
}

// NOTE: @types/react has no `command`/`commandfor` yet. React passes unknown
// lowercase attributes through unchanged.
function getToggleAttributes(linksId: string): ButtonHTMLAttributes<HTMLButtonElement> {
  return { commandfor: linksId, command: '--toggle' } as ButtonHTMLAttributes<HTMLButtonElement>;
}
