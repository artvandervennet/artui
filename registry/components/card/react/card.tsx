import { createContext, createElement } from 'react';

import { useRequiredContext } from '../../../lib/use-required-context';

import '../card-element';

import type { AnchorHTMLAttributes, HTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { CardLinkText } from '../card-element';

export type CardProps = Omit<HTMLAttributes<HTMLElement>, 'role' | 'tabIndex' | 'children'> & {
  children: ReactNode;
  /** The card takes no focus: its link does. */
  tabIndex?: never;
  /** The card has no role: its link is the one thing to activate. */
  role?: never;
};

type CardLinkNameProps<T extends string> =
  | { children: CardLinkText<T>; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { children?: never; 'aria-label': CardLinkText<T>; 'aria-labelledby'?: never }
  | { children?: never; 'aria-label'?: never; 'aria-labelledby': string };

type LinkAttributes = Omit<
  AnchorHTMLAttributes<HTMLAnchorElement>,
  'children' | 'aria-label' | 'aria-labelledby' | 'href' | 'tabIndex' | 'role'
>;

export type CardLinkProps<T extends string> = LinkAttributes &
  CardLinkNameProps<T> & {
    href: string;
    ref?: Ref<HTMLAnchorElement>;
    /** The link must stay in the Tab order: it is how keyboard users reach the card. */
    tabIndex?: never;
    role?: never;
  };

const CardContext = createContext<true | null>(null);

/**
 * React layer for `<artui-card>`. `Card` renders the element around the
 * content; `Card.Link` renders the `<a data-card-link>` the whole card
 * follows, so both are in the server HTML and the link works before
 * hydration. The types turn the element's rules into compile errors: the
 * link needs an href and a name that says where it goes ("Read more" alone
 * does not), and neither the card nor the link can leave the Tab order or
 * take a role.
 *
 * @example
 * <Card>
 *   <h3><Card.Link href="/work/solid-notes">Solid notes</Card.Link></h3>
 *   <p>A notes app that keeps your data in your own pod.</p>
 * </Card>
 */
export const Card = Object.assign(CardRoot, { Link: CardLink });

function CardRoot({ children, className, ...rest }: CardProps): ReactElement {
  return createElement(
    'artui-card',
    { ...rest, className },
    <CardContext.Provider value={true}>{children}</CardContext.Provider>,
  );
}

// A router's link component can stand in for Card.Link: put it in the card's
// heading, or give it data-card-link. The element checks its name at runtime.
function CardLink<const T extends string>(props: CardLinkProps<T>): ReactElement {
  useRequiredContext(CardContext, '[artui] <Card.Link> must be rendered inside <Card>.');
  const { children, ...linkProps } = props as LinkAttributes & {
    children?: ReactNode;
    href: string;
    ref?: Ref<HTMLAnchorElement>;
  };
  return (
    <a {...linkProps} data-card-link="">
      {children}
    </a>
  );
}
