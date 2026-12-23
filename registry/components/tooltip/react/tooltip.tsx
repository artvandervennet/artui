import { cloneElement, createElement, useId } from 'react';

import { withClassName } from '../../../lib/class-name';

import '../tooltip-element';

import type { ReactElement } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { TooltipKind } from '../tooltip-element';

export type TooltipProps<T extends string = string> = {
  /**
   * What the text is to the control: "label" names a control without text
   * of its own, such as an icon button; "description" adds to the name a
   * control already has.
   */
  kind: TooltipKind;
  /** The tooltip. Plain text, not "" or a placeholder word: a tooltip holds no links or buttons. */
  text: AccessibleText<T>;
  /** The one control the tooltip belongs to: a button, a link, a field, or an artui component that renders one. */
  children: ReactElement;
  /** Id of the tooltip; generated when left out. */
  id?: string;
  /** Class on the tooltip. */
  className?: string;
};

/** The reference props the control may already carry. */
interface ReferenceProps {
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
}

/**
 * React layer for `<artui-tooltip>`. It renders the host, the control with
 * `aria-labelledby` or `aria-describedby` pointing at the text, and the
 * text as a `<span role="tooltip" popover="manual">`, so the name or
 * description is in the server HTML. Opening, closing and placing it live in
 * the element.
 *
 *   <Tooltip kind="label" text="Bold">
 *     <button type="button"><BoldIcon aria-hidden="true" /></button>
 *   </Tooltip>
 */
export function Tooltip<T extends string>({ kind, text, children, id, className }: TooltipProps<T>): ReactElement {
  const uid = useId();
  const tooltipId = id ?? `${uid}tooltip`;
  const own = children.props as ReferenceProps;
  // An aria-labelledby the control has already is kept: the element then
  // reports that it has a name besides the tooltip.
  const reference: ReferenceProps =
    kind === 'label'
      ? { 'aria-labelledby': own['aria-labelledby'] ?? tooltipId }
      : { 'aria-describedby': joinIds(own['aria-describedby'], tooltipId) };

  // The element writes position-anchor on the tooltip when it opens, which
  // can happen before React hydrates.
  return createElement(
    'artui-tooltip',
    { kind },
    cloneElement(children, reference),
    <span
      id={tooltipId}
      role="tooltip"
      popover="manual"
      className={withClassName('artui-tooltip', className)}
      suppressHydrationWarning
    >
      {text}
    </span>,
  );
}

function joinIds(ids: string | undefined, id: string): string {
  const tokens = (ids ?? '').split(/\s+/).filter(Boolean);
  return tokens.includes(id) ? tokens.join(' ') : [...tokens, id].join(' ');
}
