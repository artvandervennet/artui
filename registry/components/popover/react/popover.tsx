import { createElement, forwardRef, useCallback, useEffect, useId, useRef } from 'react';

import { withClassName } from '../../../lib/class-name';
import { reportProblem } from '../../../lib/dev-report';
import { useOpenChange } from '../../../lib/use-element-event';
import { WCAG_NAME_ROLE_VALUE } from '../../../lib/wcag';

import '../popover-element';

import type { ButtonHTMLAttributes, ForwardedRef, ReactElement, ReactNode } from 'react';
import type { AccessibleNameProps, AccessibleText } from '../../../lib/a11y-types';
import type { PopoverPlacement } from '../popover-element';

type PanelNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

/**
 * What the panel is, chosen with `role`: left out, a plain panel of content;
 * `group`, a named group; `dialog`, a small non-modal dialog that takes focus
 * and gets a close button. A group and a dialog need a name.
 */
export type PopoverSemanticsProps =
  | { role?: never; 'aria-label'?: never; 'aria-labelledby'?: never; closeLabel?: never }
  | ({ role: 'group'; closeLabel?: never } & PanelNameProps)
  | ({
      role: 'dialog';
      /** Name of the close button a dialog gets. Defaults to "Close". */
      closeLabel?: AccessibleText;
    } & PanelNameProps);

type PopoverBaseProps = {
  children: ReactNode;
  /** Id of the panel; pass the same value to PopoverTrigger's controls. */
  id?: string;
  /** Opens or closes the popover. Left out, the element owns the open state. */
  open?: boolean;
  /** Runs when the user opens or closes the popover, also by light dismiss and Escape. */
  onOpenChange?: (open: boolean) => void;
  /** Side of the trigger the panel opens on. Defaults to "bottom-start". */
  placement?: PopoverPlacement;
  /** Gap to the trigger in CSS pixels. */
  offset?: number;
  /** Class on the panel. */
  className?: string;
};

export type PopoverProps = PopoverBaseProps & PopoverSemanticsProps;

/**
 * React layer for `<artui-popover>`. It renders the host and its panel, a
 * `<div popover>` or, for `role="dialog"`, a `<dialog popover>` with a close
 * button, so the markup is in the server HTML and opens before hydration.
 * Names are compile-time rules: a group or a dialog needs `aria-label` or
 * `aria-labelledby`, never both. Placement, focus and open state live in the
 * element.
 *
 *   <PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
 *   <Popover id="delivery">Delivered on Tuesday.</Popover>
 */
export function Popover(props: PopoverProps): ReactElement {
  const { children, id, open, onOpenChange, placement, offset, className, ...semanticsProps } = props;
  const {
    role,
    closeLabel = 'Close',
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = semanticsProps as {
    role?: 'group' | 'dialog';
    closeLabel?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };

  const hostRef = useRef<HTMLElement>(null);
  useOpenChange(hostRef, onOpenChange);
  const uid = useId();
  const panelId = id ?? `${uid}popover`;
  const isDialog = role === 'dialog';

  // The element writes `position-anchor` on open and, for a dialog without
  // controls, `tabindex`; both may land before React hydrates.
  const panelProps = {
    id: panelId,
    popover: 'auto' as const,
    className: withClassName('artui-popover', className),
    role: role === 'group' ? role : undefined,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    suppressHydrationWarning: true,
  };
  const panel = isDialog ? (
    <dialog {...panelProps}>
      {children}
      <button
        type="button"
        className="artui-popover-close"
        aria-label={closeLabel}
        {...getCommandAttributes(panelId, 'hide-popover')}
      >
        <svg
          aria-hidden="true"
          focusable="false"
          width="20"
          height="20"
          viewBox="0 0 20 20"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="4" y1="4" x2="16" y2="16" />
          <line x1="16" y1="4" x2="4" y2="16" />
        </svg>
      </button>
    </dialog>
  ) : (
    <div {...panelProps}>{children}</div>
  );

  return createElement(
    'artui-popover',
    {
      ref: hostRef,
      open: open === undefined ? undefined : String(open),
      placement,
      offset: offset === undefined ? undefined : String(offset),
      suppressHydrationWarning: true,
    },
    panel,
  );
}

// Attributes the element and PopoverTrigger own.
type BlockedTriggerAttrs = 'aria-haspopup' | 'aria-expanded' | 'aria-controls' | 'type';

type PopoverTriggerOwnProps = {
  /** The id passed to the <Popover id="..."> this trigger opens. */
  controls: string;
};

/**
 * Props for PopoverTrigger. AccessibleNameProps makes children, aria-label
 * or aria-labelledby required; the attributes the trigger wires itself are
 * left out so they can't be overridden.
 */
export type PopoverTriggerProps = PopoverTriggerOwnProps &
  AccessibleNameProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof PopoverTriggerOwnProps | BlockedTriggerAttrs>;

/**
 * A `<button commandfor command="toggle-popover">` for a Popover: the browser
 * opens and closes the panel on press, even before hydration. Several
 * triggers can open one Popover; the panel anchors to the one pressed. Call
 * `event.preventDefault()` in `onClick` to stop it opening.
 */
export const PopoverTrigger = forwardRef<HTMLButtonElement, PopoverTriggerProps>(
  function PopoverTrigger(props, forwardedRef) {
    const { controls, ...buttonProps } = props;
    const buttonRef = useRef<HTMLButtonElement | null>(null);
    const ref = useCallback(
      (button: HTMLButtonElement | null) => {
        buttonRef.current = button;
        assignRef(forwardedRef, button);
      },
      [forwardedRef],
    );

    // A trigger can sit anywhere on the page, so no element sees one whose
    // panel is missing: check it here.
    useEffect(() => {
      const button = buttonRef.current;
      if (!button) return;
      const root = button.getRootNode() as Document | ShadowRoot;
      const problem = root.getElementById(controls)
        ? null
        : {
            wcag: WCAG_NAME_ROLE_VALUE,
            message: `commandfor="${controls}" points at no element. Pass the same id to the Popover's id prop.`,
          };
      reportProblem(button, problem);
    }, [controls]);

    // The element writes aria-expanded and aria-haspopup, possibly before
    // React hydrates. Neither is rendered here: without script the browser
    // exposes the expanded state itself.
    return (
      <button
        ref={ref}
        type="button"
        aria-controls={controls}
        suppressHydrationWarning
        {...getCommandAttributes(controls, 'toggle-popover')}
        {...buttonProps}
      />
    );
  },
);

// NOTE: @types/react has no `command`/`commandfor` yet. React passes
// unknown lowercase attributes through unchanged.
function getCommandAttributes(target: string, command: string): ButtonHTMLAttributes<HTMLButtonElement> {
  return { commandfor: target, command } as ButtonHTMLAttributes<HTMLButtonElement>;
}

function assignRef<T>(ref: ForwardedRef<T>, value: T | null): void {
  if (typeof ref === 'function') ref(value);
  else if (ref) ref.current = value;
}
