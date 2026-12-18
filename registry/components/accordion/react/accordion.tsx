import { createContext, createElement, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import { toOpenValues } from '../accordion-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';
import type { AccessibleNameProps } from '../../../lib/a11y-types';
import type { AccordionChangeDetail, AccordionType } from '../accordion-element';

/** Heading levels an accordion item may use: h1 is the page title. */
export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

type AccordionSingleProps = {
  type?: 'single';
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
};

type AccordionMultipleProps = {
  type: 'multiple';
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
};

export type AccordionProps = (AccordionSingleProps | AccordionMultipleProps) & {
  /** Level of the heading every Accordion.Header renders (h2..h6). Required. */
  headingLevel: HeadingLevel;
  children: ReactNode;
  className?: string;
};

export type AccordionItemProps = {
  /** Stable identifier, written to data-value on the panel. Required; runtime-validated for uniqueness. */
  value: string;
  /** Marks the item non-interactive: its button gets aria-disabled and does not toggle. */
  disabled?: boolean;
  children: ReactNode;
  /** Class on both elements of the item: its heading and its panel. */
  className?: string;
};

export type AccordionHeaderProps = {
  children: ReactNode;
  className?: string;
};

export type AccordionTriggerProps = AccessibleNameProps & {
  className?: string;
};

export type AccordionPanelProps = {
  children: ReactNode;
  className?: string;
};

interface RootContextValue {
  headingLevel: HeadingLevel;
  openValues: readonly string[];
}

interface ItemContextValue {
  value: string;
  panelId: string;
  isDisabled: boolean;
  isOpen: boolean;
  className: string | undefined;
}

const RootContext = createContext<RootContextValue | null>(null);
const ItemContext = createContext<ItemContextValue | null>(null);

/**
 * React layer for `<artui-accordion>`. Each item renders as two siblings
 * inside the element: the heading with the trigger button in it, then the
 * panel. The layer writes the ids, `commandfor`, `aria-expanded` and the
 * closed panels' `hidden`, so the server HTML already shows the final state
 * and hydration finds nothing to change. The types turn the element's rules
 * into compile errors.
 *
 * @example
 * <Accordion headingLevel={3}>
 *   <Accordion.Item value="faq-1">
 *     <Accordion.Header><Accordion.Trigger>Question one?</Accordion.Trigger></Accordion.Header>
 *     <Accordion.Panel>Answer one.</Accordion.Panel>
 *   </Accordion.Item>
 * </Accordion>
 */
export const Accordion = Object.assign(AccordionRoot, {
  Item: AccordionItem,
  Header: AccordionHeader,
  Trigger: AccordionTrigger,
  Panel: AccordionPanel,
});

function AccordionRoot(props: AccordionProps): ReactElement {
  const { headingLevel, children, className } = props;
  const type: AccordionType = props.type ?? 'single';
  const ref = useRef<HTMLElement>(null);
  const openValues = toOpenValues(props.value ?? props.defaultValue);

  useElementEvent<CustomEvent<AccordionChangeDetail>>(ref, 'artui-change', (event) => {
    // A nested accordion's event bubbles through this host too.
    if (event.target !== ref.current) return;
    notifyValueChange(props, event.detail.value);
  });

  // The element reads the heading level from the markup, so headingLevel
  // only picks the tag Accordion.Header renders.
  return createElement(
    'artui-accordion',
    {
      ref,
      type,
      value: props.value === undefined ? undefined : openValues.join(' '),
      className,
    },
    <RootContext.Provider value={{ headingLevel, openValues }}>{children}</RootContext.Provider>,
  );
}

// An item has no element of its own: its heading and panel are direct
// children of <artui-accordion>, so the heading keeps its place in the page
// outline.
function AccordionItem({ value, disabled = false, children, className }: AccordionItemProps): ReactElement {
  const { openValues } = useRoot('Item');
  const id = useId();
  const context: ItemContextValue = {
    value,
    panelId: `${id}panel`,
    isDisabled: disabled,
    isOpen: openValues.includes(value),
    className,
  };
  return <ItemContext.Provider value={context}>{children}</ItemContext.Provider>;
}

function AccordionHeader({ children, className }: AccordionHeaderProps): ReactElement {
  const { headingLevel } = useRoot('Header');
  const item = useItem('Header');
  const Heading = `h${headingLevel}` as const;
  return <Heading className={joinClassNames(item.className, className)}>{children}</Heading>;
}

// The button carries the name, so aria-label and aria-labelledby land on it
// and the heading takes its text from the button.
function AccordionTrigger({ className, ...nameProps }: AccordionTriggerProps): ReactElement {
  const { panelId, isOpen, isDisabled } = useItem('Trigger');
  return (
    <button
      type="button"
      {...getToggleAttributes(panelId)}
      aria-expanded={isOpen}
      // aria-disabled, not disabled: the button stays in the Tab order, so
      // keyboard and screen reader users find the item and hear that it is
      // unavailable, and focus is not lost when an item becomes disabled.
      aria-disabled={isDisabled ? 'true' : undefined}
      className={className}
      {...nameProps}
    />
  );
}

function AccordionPanel({ children, className }: AccordionPanelProps): ReactElement {
  const item = useItem('Panel');
  return (
    <div
      id={item.panelId}
      data-value={item.value}
      tabIndex={-1}
      // NOTE: React 19 (19.2 and 19.3 checked) writes `hidden` as a boolean
      // whatever string it gets, so `hidden="until-found"` can't be rendered
      // and the server HTML carries plain `hidden`. The element switches
      // closed panels to `until-found` when it upgrades. React hydrates
      // `hidden` by presence only, so that switch logs no mismatch.
      hidden={!item.isOpen}
      className={joinClassNames(item.className, className)}
    >
      {children}
    </div>
  );
}

// NOTE: @types/react has no `command`/`commandfor` yet. React passes unknown
// lowercase attributes through unchanged.
function getToggleAttributes(panelId: string): ButtonHTMLAttributes<HTMLButtonElement> {
  return { commandfor: panelId, command: '--toggle' } as ButtonHTMLAttributes<HTMLButtonElement>;
}

function useRoot(componentName: string): RootContextValue {
  return useRequiredContext(
    RootContext,
    `[artui] <Accordion.${componentName}> must be rendered inside <Accordion>.`,
  );
}

function useItem(componentName: string): ItemContextValue {
  return useRequiredContext(
    ItemContext,
    `[artui] <Accordion.${componentName}> must be rendered inside <Accordion.Item>.`,
  );
}

function joinClassNames(...classNames: Array<string | undefined>): string | undefined {
  return classNames.filter(Boolean).join(' ') || undefined;
}

function notifyValueChange(props: AccordionProps, value: string[]): void {
  if (props.type === 'multiple') {
    props.onValueChange?.(value);
    return;
  }
  // Single mode reports the item the user opened, not a close.
  const [opened] = value;
  if (opened !== undefined) props.onValueChange?.(opened);
}
