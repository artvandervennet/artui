import { Children, createContext, createElement, useId, useRef, useState } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import { TREE_EXPANDED_CHANGE_EVENT, TREE_SELECTION_CHANGE_EVENT } from '../tree-element';

import type { MouseEvent, ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { TreeExpandedChangeDetail, TreeSelectionChangeDetail, TreeSelectionMode } from '../tree-element';

/** The tree's name: exactly one of the two. */
type TreeNameProps<L extends string> =
  | { 'aria-label': AccessibleText<L>; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

/** Controlled with the value and its handler together, or uncontrolled. */
type TreeValueProps<V> =
  | { value: V; onValueChange: (value: V) => void; defaultValue?: never }
  | { value?: never; onValueChange?: (value: V) => void; defaultValue?: V };

/** The value's type follows the mode: none, one string, or a list. */
type TreeSelectionProps =
  | { selectionMode?: 'none'; value?: never; defaultValue?: never; onValueChange?: never }
  | ({ selectionMode: 'single' } & TreeValueProps<string>)
  | ({ selectionMode: 'multiple' } & TreeValueProps<string[]>);

type TreeExpandedProps =
  | { expanded: string[]; onExpandedChange: (expanded: string[]) => void; defaultExpanded?: never }
  | { expanded?: never; onExpandedChange?: (expanded: string[]) => void; defaultExpanded?: string[] };

export type TreeProps<L extends string = string> = TreeNameProps<L> &
  TreeSelectionProps &
  TreeExpandedProps & {
    /** The Tree.Item elements of the top level. */
    children: ReactNode;
    /** Class on <artui-tree>. */
    className?: string;
  };

/** A parent names itself with `label` and holds its children; a leaf may be named by its text instead. */
type TreeItemContentProps<L extends string, C extends string> =
  | { label: AccessibleText<L>; children?: ReactNode }
  | { label?: never; children: C & AccessibleText<C> };

export type TreeItemProps<L extends string = string, C extends string = string> = TreeItemContentProps<L, C> & {
  /** Identifies the item in value, expanded and the events. Unique in the tree. */
  value: string;
  /** Opens the item at first, when the tree's expanded is not controlled. */
  defaultExpanded?: boolean;
  /** Makes the item a link, which Enter, Space and a click follow. Only in a tree without selection. */
  href?: string;
  /** Marks the link of the current page. */
  'aria-current'?: 'page' | 'location' | 'true';
  /** Runs when the item is clicked, or activated with Enter or Space. */
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  /** Class on the item's <li>. */
  className?: string;
};

/** Every prop as the root reads it; the public types above keep the rules. */
interface LooseTreeProps {
  'aria-label'?: string;
  'aria-labelledby'?: string;
  selectionMode?: TreeSelectionMode;
  value?: string | string[];
  defaultValue?: string | string[];
  onValueChange?: (value: never) => void;
  expanded?: string[];
  defaultExpanded?: string[];
  onExpandedChange?: (expanded: string[]) => void;
  children: ReactNode;
  className?: string;
}

interface LooseTreeItemProps {
  label?: string;
  children?: ReactNode;
  value: string;
  defaultExpanded?: boolean;
  href?: string;
  'aria-current'?: 'page' | 'location' | 'true';
  onClick?: (event: MouseEvent<HTMLElement>) => void;
  className?: string;
}

interface TreeContextValue {
  mode: TreeSelectionMode;
  selected: readonly string[];
  /** Whether the item of `value` renders open. */
  isExpanded: (value: string, isDefaultExpanded: boolean) => boolean;
}

const TreeContext = createContext<TreeContextValue | null>(null);

/**
 * React layer for `<artui-tree>`: a nested list that the element turns into a
 * tree view, one Tab stop with arrow-key navigation, for application UI such
 * as a file tree.
 *
 *   <Tree aria-label="Files" selectionMode="single" defaultValue="readme">
 *     <Tree.Item value="src" label="src" defaultExpanded>
 *       <Tree.Item value="index">index.ts</Tree.Item>
 *     </Tree.Item>
 *     <Tree.Item value="readme">README.md</Tree.Item>
 *   </Tree>
 *
 * The layer renders the roles, rows, toggles, `aria-expanded`,
 * `aria-selected` and the closed groups' `hidden`, so the server HTML
 * already shows the first state. The types require exactly one name, make
 * `value` a string in single mode and a list in multiple mode, and give
 * every item text.
 */
export const Tree = Object.assign(TreeRoot, { Item: TreeItem });

function TreeRoot<const L extends string>(props: TreeProps<L>): ReactElement {
  const loose = props as LooseTreeProps;
  const mode = loose.selectionMode ?? 'none';
  const ref = useRef<HTMLElement>(null);
  // The element owns the state after the server HTML; React renders only the
  // first state, and a controlled one each time it changes.
  const [initialSelected] = useState(() => toValues(loose.defaultValue));
  const [initialExpanded] = useState(() => loose.defaultExpanded ?? []);
  const selected = loose.value === undefined ? initialSelected : toValues(loose.value);
  const expanded = loose.expanded;

  useElementEvent<CustomEvent<TreeSelectionChangeDetail>>(ref, TREE_SELECTION_CHANGE_EVENT, (event) => {
    if (event.target !== ref.current) return;
    const onValueChange = loose.onValueChange as ((value: string | string[]) => void) | undefined;
    onValueChange?.(mode === 'multiple' ? event.detail.value : (event.detail.value[0] ?? ''));
  });

  useElementEvent<CustomEvent<TreeExpandedChangeDetail>>(ref, TREE_EXPANDED_CHANGE_EVENT, (event) => {
    if (event.target !== ref.current) return;
    loose.onExpandedChange?.(event.detail.expanded);
  });

  const context: TreeContextValue = {
    mode,
    selected,
    isExpanded: (value, isDefaultExpanded) =>
      expanded === undefined ? isDefaultExpanded || initialExpanded.includes(value) : expanded.includes(value),
  };

  // suppressHydrationWarning: the element moves the Tab stop and keeps the
  // state the user changed before React hydrated.
  return createElement(
    'artui-tree',
    {
      ref,
      className: loose.className,
      'selection-mode': mode === 'none' ? undefined : mode,
      value: toHostValue(loose.value, mode),
      expanded: expanded === undefined ? undefined : JSON.stringify(expanded),
      suppressHydrationWarning: true,
    },
    <ul
      role="tree"
      aria-label={loose['aria-label']}
      aria-labelledby={loose['aria-labelledby']}
      aria-multiselectable={mode === 'multiple' ? true : undefined}
    >
      <TreeContext.Provider value={context}>{loose.children}</TreeContext.Provider>
    </ul>,
  );
}

function TreeItem<const L extends string, const C extends string>(props: TreeItemProps<L, C>): ReactElement {
  const { label, children, value, defaultExpanded = false, href, onClick, className } = props as LooseTreeItemProps;
  const tree = useRequiredContext(TreeContext, '[artui] <Tree.Item> must be rendered inside <Tree>.');
  const groupId = `${useId()}group`;
  const text = label ?? children;
  const nested = label === undefined ? null : children;
  const isParent = Children.toArray(nested).length > 0;
  const isOpen = isParent && tree.isExpanded(value, defaultExpanded);
  const isSelectable = tree.mode !== 'none' && href === undefined;
  const state = {
    'aria-expanded': isParent ? isOpen : undefined,
    'aria-selected': isSelectable ? tree.selected.includes(value) : undefined,
    // The element picks the one item that is a Tab stop.
    tabIndex: -1,
    suppressHydrationWarning: true,
  };
  const handleClick = onClick && ((event: MouseEvent<HTMLElement>) => {
    if (isOwnClick(event)) onClick(event);
  });
  const toggle = isParent ? <span data-artui-tree-toggle="" aria-hidden="true" /> : null;
  const group = isParent ? (
    <ul id={groupId} role="group" hidden={!isOpen} suppressHydrationWarning>
      {nested}
    </ul>
  ) : null;

  if (href !== undefined) {
    // The link is the treeitem, as in the APG navigation tree; its group is a
    // sibling, so the link owns it.
    return (
      <li role="none" data-value={value} className={className}>
        <a
          href={href}
          // eslint-disable-next-line jsx-a11y/role-has-required-aria-props -- ARIA 1.2 dropped aria-selected from treeitem's required states, and the APG forbids it on a link, which is never selected
          role="treeitem"
          data-artui-tree-row=""
          aria-owns={isParent ? groupId : undefined}
          aria-current={props['aria-current']}
          onClick={handleClick}
          {...state}
        >
          {toggle}
          {text}
        </a>
        {group}
      </li>
    );
  }

  return (
    // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/role-has-required-aria-props -- the element turns Enter and Space into this click; aria-selected is in `state` when the item can be selected (APG)
    <li role="treeitem" data-value={value} className={className} onClick={handleClick} {...state}>
      <span data-artui-tree-row="">
        {toggle}
        {text}
      </span>
      {group}
    </li>
  );
}

// A click in a nested item bubbles through this one, and the toggle opens
// rather than activates: neither is this item's click.
function isOwnClick(event: MouseEvent<HTMLElement>): boolean {
  const target = event.target as Element;
  return target.closest('[role="treeitem"]') === event.currentTarget && !target.closest('[data-artui-tree-toggle]');
}

function toValues(value: string | string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  if (typeof value === 'string') return value === '' ? [] : [value];
  return value;
}

function toHostValue(value: string | string[] | undefined, mode: TreeSelectionMode): string | undefined {
  if (value === undefined || mode === 'none') return undefined;
  return mode === 'multiple' ? JSON.stringify(value) : (value as string);
}
