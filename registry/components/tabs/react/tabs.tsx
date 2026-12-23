import { createContext, createElement, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import '../tabs-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { TabsActivation, TabsChangeDetail, TabsOrientation } from '../tabs-element';

// One of the two is required: the server HTML must already show the
// selected tab, or the page shifts when the element picks one.
type TabsValueProps =
  | { value: string; defaultValue?: never }
  | { value?: never; defaultValue: string };

export type TabsProps = TabsValueProps & {
  /** Runs with the value of the tab the user selects, by click, keyboard or find-in-page. */
  onValueChange?: (value: string) => void;
  /** Which arrow keys move between tabs. Default "horizontal". */
  orientation?: TabsOrientation;
  /** "automatic" selects the tab an arrow key focuses; "manual" waits for Enter or Space. Default "automatic". */
  activation?: TabsActivation;
  children: ReactNode;
  className?: string;
};

type TabsListNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type TabsListProps = TabsListNameProps & {
  children: ReactNode;
  className?: string;
};

// The text is the name; an icon-only tab takes aria-label or aria-labelledby.
type TabNameProps =
  | { children: ReactNode; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { children?: ReactNode; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { children?: ReactNode; 'aria-label'?: never; 'aria-labelledby': string };

export type TabsTabProps = TabNameProps & {
  /** Pairs the tab with the Tabs.Panel of the same value. */
  value: string;
  /** Keeps the tab focusable, with aria-disabled, but never selects it. */
  disabled?: boolean;
  className?: string;
};

export type TabsPanelProps = {
  /** The value of the tab that shows this panel. */
  value: string;
  children: ReactNode;
  className?: string;
};

interface TabsContextValue {
  idPrefix: string;
  selected: string;
  orientation: TabsOrientation;
}

const TabsContext = createContext<TabsContextValue | null>(null);

/**
 * React layer for `<artui-tabs>`. It renders the tab list, the tabs and every
 * panel with their roles, ids, `aria-selected`, roving tabindex and the other
 * panels `hidden`, so the server HTML already shows the selected tab and
 * nothing moves when the element upgrades. The types make a selected value
 * and a name for the tab list required.
 *
 * @example
 * <Tabs defaultValue="profile">
 *   <Tabs.List aria-label="Account">
 *     <Tabs.Tab value="profile">Profile</Tabs.Tab>
 *     <Tabs.Tab value="security">Security</Tabs.Tab>
 *   </Tabs.List>
 *   <Tabs.Panel value="profile">…</Tabs.Panel>
 *   <Tabs.Panel value="security">…</Tabs.Panel>
 * </Tabs>
 */
export const Tabs = Object.assign(TabsRoot, {
  List: TabsList,
  Tab: TabsTab,
  Panel: TabsPanel,
});

function TabsRoot(props: TabsProps): ReactElement {
  const { onValueChange, orientation = 'horizontal', activation, children, className } = props;
  const ref = useRef<HTMLElement>(null);
  const idPrefix = useId();
  const selected = props.value ?? props.defaultValue ?? '';

  useElementEvent<CustomEvent<TabsChangeDetail>>(ref, 'artui-change', (event) => {
    // Nested tabs fire through this host too.
    if (event.target !== ref.current) return;
    onValueChange?.(event.detail.value);
  });

  return createElement(
    'artui-tabs',
    {
      ref,
      value: props.value,
      orientation: props.orientation,
      activation,
      className,
    },
    <TabsContext.Provider value={{ idPrefix, selected, orientation }}>{children}</TabsContext.Provider>,
  );
}

function TabsList({ children, className, ...nameProps }: TabsListProps): ReactElement {
  const { orientation } = useTabs('List');
  return (
    <div role="tablist" aria-orientation={orientation} className={className} {...nameProps}>
      {children}
    </div>
  );
}

function TabsTab({ value, disabled = false, className, ...nameProps }: TabsTabProps): ReactElement {
  const { idPrefix, selected } = useTabs('Tab');
  const isSelected = value === selected;
  return (
    <button
      type="button"
      role="tab"
      id={getTabId(idPrefix, value)}
      value={value}
      aria-selected={isSelected}
      // aria-disabled, not disabled: the tab stays reachable with the arrow
      // keys, so keyboard and screen reader users find it and hear it is unavailable.
      aria-disabled={disabled ? 'true' : undefined}
      tabIndex={isSelected ? 0 : -1}
      className={className}
      {...nameProps}
    />
  );
}

function TabsPanel({ value, children, className }: TabsPanelProps): ReactElement {
  const { idPrefix, selected } = useTabs('Panel');
  return (
    <div
      role="tabpanel"
      aria-labelledby={getTabId(idPrefix, value)}
      data-value={value}
      // NOTE: React 19 renders `hidden` as a boolean whatever string it gets,
      // so the server HTML carries plain `hidden`; the element switches it to
      // `until-found` and adds tabindex="0" to a panel with nothing focusable.
      hidden={value !== selected}
      suppressHydrationWarning
      className={className}
    >
      {children}
    </div>
  );
}

// Values may hold characters an id list cannot, such as spaces.
function getTabId(idPrefix: string, value: string): string {
  return `${idPrefix}tab-${encodeURIComponent(value)}`;
}

function useTabs(componentName: string): TabsContextValue {
  return useRequiredContext(TabsContext, `[artui] <Tabs.${componentName}> must be rendered inside <Tabs>.`);
}
