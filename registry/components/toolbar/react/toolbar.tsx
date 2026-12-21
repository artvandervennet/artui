import { createContext, createElement, useEffect, useState } from 'react';

import { useRequiredContext } from '../../../lib/use-required-context';

import { HYDRATING_ATTRIBUTE } from '../toolbar-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ToolbarOrientation } from '../toolbar-element';

// Exactly one name: aria-label, or aria-labelledby pointing at a visible heading.
// Generic, so a literal such as "" or "image" is checked, not widened to string.
type NameProps<L extends string> =
  | { 'aria-label': AccessibleText<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type ToolbarProps<L extends string = string> = NameProps<L> & {
  /** Which arrow keys move between the controls. Default "horizontal". */
  orientation?: ToolbarOrientation;
  /** Id of the element the toolbar acts on, such as the editor. */
  'aria-controls'?: string;
  // Set from orientation. JSX skips the excess-property check for hyphenated names.
  'aria-orientation'?: never;
  /** The controls: buttons, toggles, menu buttons, links, Toolbar.Group and Toolbar.Separator. */
  children: ReactNode;
  className?: string;
};

export type ToolbarGroupProps<L extends string = string> = NameProps<L> & {
  children: ReactNode;
  className?: string;
};

export type ToolbarSeparatorProps = {
  className?: string;
};

const ToolbarContext = createContext<ToolbarOrientation | null>(null);

/**
 * React layer for `<artui-toolbar>`: a named row of controls that is one Tab
 * stop, with the arrow keys moving between them. It renders the host with
 * its role and orientation, so the server HTML is complete, and makes a name
 * required. The children are free: the element finds the controls in the
 * DOM. It writes their tabindex only once React has hydrated, so React
 * finds its server HTML unchanged.
 *
 * @example
 * <Toolbar aria-label="Text formatting">
 *   <Toolbar.Group aria-label="Style">
 *     <Toggle>Bold</Toggle>
 *     <Toggle>Italic</Toggle>
 *   </Toolbar.Group>
 *   <Toolbar.Separator />
 *   <Button onClick={copy}>Copy</Button>
 * </Toolbar>
 */
export const Toolbar = Object.assign(ToolbarRoot, {
  Group: ToolbarGroup,
  Separator: ToolbarSeparator,
});

function ToolbarRoot<const L extends string>({ orientation, children, className, ...attributes }: ToolbarProps<L>): ReactElement {
  const [isHydrating, setIsHydrating] = useState(true);
  useEffect(() => setIsHydrating(false), []);

  return createElement(
    'artui-toolbar',
    {
      role: 'toolbar',
      orientation,
      'aria-orientation': orientation ?? 'horizontal',
      className,
      [HYDRATING_ATTRIBUTE]: isHydrating ? '' : undefined,
      ...attributes,
    },
    <ToolbarContext.Provider value={orientation ?? 'horizontal'}>{children}</ToolbarContext.Provider>,
  );
}

function ToolbarGroup<const L extends string>({ children, className, ...nameProps }: ToolbarGroupProps<L>): ReactElement {
  useToolbar('Group');
  return (
    <div role="group" className={className} {...nameProps}>
      {children}
    </div>
  );
}

// The rule runs across the toolbar, so its orientation is the other one.
function ToolbarSeparator({ className }: ToolbarSeparatorProps): ReactElement {
  const orientation = useToolbar('Separator');
  return (
    <div
      role="separator"
      aria-orientation={orientation === 'horizontal' ? 'vertical' : 'horizontal'}
      className={className}
    />
  );
}

function useToolbar(componentName: string): ToolbarOrientation {
  return useRequiredContext(ToolbarContext, `[artui] <Toolbar.${componentName}> must be rendered inside <Toolbar>.`);
}
