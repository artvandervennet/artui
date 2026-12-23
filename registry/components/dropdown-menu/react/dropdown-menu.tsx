import { createContext, createElement, useContext, useId, useRef } from 'react';

import { withClassName } from '../../../lib/class-name';
import { useOpenChange } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import '../dropdown-menu-element';
import '../menubar-element';

import type { ButtonHTMLAttributes, HTMLAttributes, ReactElement, ReactNode } from 'react';
import type { AccessibleNameFields, AccessibleNameProps, AccessibleText } from '../../../lib/a11y-types';

/** The ids that tie a trigger to the menu it opens. */
interface MenuIds {
  triggerId: string;
  menuId: string;
}

interface RootIds extends MenuIds {
  isOpen: boolean;
  isInBar: boolean;
}

const RootContext = createContext<RootIds | null>(null);
const SubContext = createContext<MenuIds | null>(null);
const BarContext = createContext(false);

function useRoot(componentName: string): RootIds {
  return useRequiredContext(
    RootContext,
    `[artui] <DropdownMenu.${componentName}> must be rendered inside <DropdownMenu>.`,
  );
}

function useSub(componentName: string): MenuIds {
  return useRequiredContext(
    SubContext,
    `[artui] <DropdownMenu.${componentName}> must be rendered inside <DropdownMenu.Sub>.`,
  );
}

interface DropdownMenuRootProps {
  children: ReactNode;
  /** When provided, the menu is controlled externally. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
}

function DropdownMenuRoot({ children, open, onOpenChange }: DropdownMenuRootProps): ReactElement {
  const hostRef = useRef<HTMLElement>(null);
  const id = useId();
  const isInBar = useContext(BarContext);
  useOpenChange(hostRef, onOpenChange);

  const ids: RootIds = { triggerId: `${id}-trigger`, menuId: `${id}-menu`, isOpen: open === true, isInBar };
  // In a bar the trigger and menu sit directly in <artui-menubar>, which owns them.
  if (isInBar) {
    if (open !== undefined || onOpenChange) {
      throw new Error('[artui] A <DropdownMenu> inside <DropdownMenu.Bar> takes no open or onOpenChange: the bar opens its menus.');
    }
    return <RootContext.Provider value={ids}>{children}</RootContext.Provider>;
  }
  return createElement(
    'artui-menu',
    { ref: hostRef, open: open === undefined ? undefined : String(open) },
    <RootContext.Provider value={ids}>{children}</RootContext.Provider>,
  );
}

type TriggerProps = AccessibleNameProps & {
  className?: string;
  disabled?: boolean;
};

function Trigger({ className, disabled, ...nameProps }: TriggerProps): ReactElement {
  const { triggerId, menuId, isOpen, isInBar } = useRoot('Trigger');
  const { children, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy } =
    nameProps as AccessibleNameFields;

  // In a bar the element moves tabindex from button to button, often before
  // hydration: suppressHydrationWarning keeps React from calling it a mismatch.
  return (
    <button
      type="button"
      id={triggerId}
      {...getInvokerAttributes(menuId)}
      role={isInBar ? 'menuitem' : undefined}
      aria-haspopup="menu"
      aria-expanded={isOpen}
      aria-controls={menuId}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      disabled={disabled}
      className={withClassName('artui-dropdown-trigger', className)}
      suppressHydrationWarning={isInBar}
    >
      {children}
    </button>
  );
}

interface ContextTriggerProps<L extends string> {
  /** What the user right-clicks, long-presses or focuses: content that holds a focusable element. */
  children: ReactNode;
  /** The menu's accessible name, such as "File actions". */
  menuLabel: AccessibleText<L>;
  className?: string;
}

// The menu's aria-labelledby points at the trigger id. Here that id is on a
// hidden element with the menu's name: a referenced hidden element still
// names, and Content stays the same for both kinds of trigger.
function ContextTrigger<const L extends string>({
  children,
  menuLabel,
  className,
}: ContextTriggerProps<L>): ReactElement {
  const { triggerId, isInBar } = useRoot('ContextTrigger');
  if (isInBar) {
    throw new Error('[artui] <DropdownMenu.ContextTrigger> cannot be used in <DropdownMenu.Bar>: a menubar opens its menus from Trigger buttons.');
  }
  return (
    <div data-artui-context-trigger="" className={withClassName('artui-dropdown-context-trigger', className)}>
      <span id={triggerId} hidden>
        {menuLabel}
      </span>
      {children}
    </div>
  );
}

type BarProps<L extends string> = {
  /** One DropdownMenu per menu, each with a Trigger and its Content. */
  children: ReactNode;
  className?: string;
} & (
  | { 'aria-label': AccessibleText<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string }
);

/**
 * An application menubar (File, Edit, View) around several DropdownMenus.
 * It needs a name; its menus take no `open` or `onOpenChange`.
 */
function Bar<const L extends string>({ children, className, ...nameProps }: BarProps<L>): ReactElement {
  const { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy } = nameProps as AccessibleNameFields;
  return createElement(
    'artui-menubar',
    { role: 'menubar', 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy, className },
    <BarContext.Provider value>{children}</BarContext.Provider>,
  );
}

interface ContentProps {
  children: ReactNode;
  className?: string;
}

function Content({ children, className }: ContentProps): ReactElement {
  const { triggerId, menuId } = useRoot('Content');
  return (
    <MenuPopover menuId={menuId} triggerId={triggerId} className={className}>
      {children}
    </MenuPopover>
  );
}

interface ItemProps {
  children: ReactNode;
  onSelect: () => void;
  disabled?: boolean;
  className?: string;
}

function Item({ children, onSelect, disabled, className }: ItemProps): ReactElement {
  useRoot('Item');
  // suppressHydrationWarning: see MenuPopover.
  return (
    <button
      type="button"
      aria-disabled={disabled ? 'true' : undefined}
      className={withClassName('artui-dropdown-item', className)}
      onClick={() => onSelect()}
      suppressHydrationWarning
    >
      {children}
    </button>
  );
}

interface SeparatorProps {
  className?: string;
}

function Separator({ className }: SeparatorProps): ReactElement {
  return (
    <hr aria-hidden="true" className={withClassName('artui-dropdown-separator', className)} />
  );
}

interface SubProps {
  children: ReactNode;
}

function Sub({ children }: SubProps): ReactElement {
  const id = useId();
  const ids: MenuIds = { triggerId: `${id}-sub-trigger`, menuId: `${id}-sub-menu` };
  return <SubContext.Provider value={ids}>{children}</SubContext.Provider>;
}

type SubTriggerProps = AccessibleNameProps & {
  className?: string;
  disabled?: boolean;
};

function SubTrigger({ className, disabled, ...nameProps }: SubTriggerProps): ReactElement {
  const { triggerId, menuId } = useSub('SubTrigger');
  const { children, 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledBy } =
    nameProps as AccessibleNameFields;

  // suppressHydrationWarning: see MenuPopover.
  return (
    <button
      type="button"
      id={triggerId}
      {...getInvokerAttributes(menuId)}
      aria-haspopup="menu"
      aria-expanded={false}
      aria-controls={menuId}
      aria-disabled={disabled ? 'true' : undefined}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={withClassName('artui-dropdown-item artui-dropdown-subtrigger', className)}
      suppressHydrationWarning
    >
      {children}
    </button>
  );
}

interface SubContentProps {
  children: ReactNode;
  className?: string;
}

function SubContent({ children, className }: SubContentProps): ReactElement {
  const { triggerId, menuId } = useSub('SubContent');
  return (
    <MenuPopover menuId={menuId} triggerId={triggerId} className={className}>
      {children}
    </MenuPopover>
  );
}

interface MenuPopoverProps extends MenuIds {
  children: ReactNode;
  className?: string;
}

// The focusgroup sits inside the popover, not on it: Chromium drops the
// focusgroup keys on a popover element. The markup carries no menu roles,
// because explicit roles block what focusgroup infers. Where the browser has
// no focusgroup, the element adds role="menu" here and role="menuitem" and
// tabindex="-1" on the items before React hydrates; the server cannot know
// which browser runs the page, hence suppressHydrationWarning on those nodes.
function MenuPopover({ menuId, triggerId, className, children }: MenuPopoverProps): ReactElement {
  return (
    <div id={menuId} popover="auto" className={withClassName('artui-dropdown-content', className)}>
      <div {...MENU_GROUP_ATTRIBUTES} aria-labelledby={triggerId} suppressHydrationWarning>
        {children}
      </div>
    </div>
  );
}

// NOTE: @types/react has no `commandfor`, `command` or `focusgroup` yet.
// React passes unknown lowercase attributes through unchanged.
function getInvokerAttributes(menuId: string): ButtonHTMLAttributes<HTMLButtonElement> {
  return { commandfor: menuId, command: 'toggle-popover' } as ButtonHTMLAttributes<HTMLButtonElement>;
}

const MENU_GROUP_ATTRIBUTES = { focusgroup: 'menu nomemory' } as HTMLAttributes<HTMLDivElement>;

/**
 * React layer for `<artui-menu>`, following the WAI-ARIA APG Menu Button
 * pattern. It writes the trigger, popover and item markup with matching ids
 * (from `useId`, so server and client agree) and keeps today's compile-time
 * rules: triggers need an accessible name and every Item needs `onSelect`.
 * Keyboard, focus and open state live in the element.
 *
 * `ContextTrigger` in place of `Trigger` makes it a context menu that opens
 * on a right click in its children; `Bar` around several DropdownMenus makes
 * them one menubar (`<artui-menubar>`).
 *
 * @example
 * <DropdownMenu>
 *   <DropdownMenu.Trigger>Account</DropdownMenu.Trigger>
 *   <DropdownMenu.Content>
 *     <DropdownMenu.Item onSelect={goToProfile}>Profile</DropdownMenu.Item>
 *     <DropdownMenu.Separator />
 *     <DropdownMenu.Sub>
 *       <DropdownMenu.SubTrigger>Preferences</DropdownMenu.SubTrigger>
 *       <DropdownMenu.SubContent>
 *         <DropdownMenu.Item onSelect={setLight}>Light theme</DropdownMenu.Item>
 *       </DropdownMenu.SubContent>
 *     </DropdownMenu.Sub>
 *   </DropdownMenu.Content>
 * </DropdownMenu>
 */
export const DropdownMenu = Object.assign(DropdownMenuRoot, {
  Bar,
  ContextTrigger,
  Trigger,
  Content,
  Item,
  Separator,
  Sub,
  SubTrigger,
  SubContent,
});
