import { createElement, useId, useRef, useState } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';

import '../disclosure-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { DisclosureOpenChangeDetail } from '../disclosure-element';

/** Heading levels the heading shape may use: h1 is the page title. */
export type HeadingLevel = 2 | 3 | 4 | 5 | 6;

/** What the toggle reads: text, or markup such as a picture with a name. */
export type DisclosureSummary = AccessibleText | ReactElement;

type DisclosureShapeProps =
  | {
      /** Renders `<details>`. Leave headingLevel out. */
      headingLevel?: never;
      /** Exclusive group: opening one `<details>` with this name closes the others. */
      name?: string;
    }
  | {
      /** Renders a real heading of this level holding the toggle button, for a section that needs one. */
      headingLevel: HeadingLevel;
      /** A `name` group needs `<details>`; for a set of sections under headings, use Accordion. */
      name?: never;
    };

export type DisclosureProps = DisclosureShapeProps & {
  /** What the toggle reads: say what it shows, such as "Show filters". Required. */
  summary: DisclosureSummary;
  /** Other words while open, such as "Show less". The toggle reads `summary` while closed. */
  openSummary?: DisclosureSummary;
  /** Opens or closes the disclosure. The user can still toggle it: update `open` in `onOpenChange`. */
  open?: boolean;
  /** Uncontrolled initial state. The server HTML already shows it open. */
  defaultOpen?: boolean;
  /** Runs when the state changes other than through `open`: a click, find-in-page, a `name` group. */
  onOpenChange?: (open: boolean) => void;
  children: ReactNode;
  className?: string;
};

/**
 * React layer for `<artui-disclosure>`. It renders a `<details>` with its
 * `<summary>`, which opens and closes without script, or with
 * `headingLevel` a heading holding the toggle button and the panel after
 * it. The types turn the element's rules into compile errors: a summary is
 * required, a heading level is 2 to 6, and a `name` group needs `<details>`.
 *
 * @example
 * <Disclosure summary="Show filters">
 *   <FilterForm />
 * </Disclosure>
 */
export function Disclosure(props: DisclosureProps): ReactElement {
  const { summary, openSummary, open, defaultOpen = false, onOpenChange, children, className } = props;
  const hostRef = useRef<HTMLElement>(null);
  const panelId = `${useId()}panel`;
  // NOTE: React writes `open`, `aria-expanded` and `hidden` only when its
  // value changes. The element changes them on every toggle, so the layer
  // keeps that state too: React's value then matches the page, and the
  // next change React makes is written.
  const [isOpen, setIsOpen] = useState(open ?? defaultOpen);
  const isShown = open ?? isOpen;

  useElementEvent<CustomEvent<DisclosureOpenChangeDetail>>(hostRef, 'artui-open-change', (event) => {
    // A nested disclosure's event bubbles through this host too.
    if (event.target !== hostRef.current) return;
    setIsOpen(event.detail.open);
    onOpenChange?.(event.detail.open);
  });

  const text = renderSummary(summary, openSummary);
  const content =
    props.headingLevel === undefined ? (
      <details open={isShown} name={props.name}>
        <summary>{text}</summary>
        {children}
      </details>
    ) : (
      <HeadingShape level={props.headingLevel} panelId={panelId} isOpen={isShown} text={text}>
        {children}
      </HeadingShape>
    );

  // `open` on the host only when controlled: a change there is the page's
  // own, so the element applies it without reporting it back. The element
  // writes `open` on the host itself before hydration.
  return createElement(
    'artui-disclosure',
    { ref: hostRef, open, className, suppressHydrationWarning: true },
    content,
  );
}

interface HeadingShapeProps {
  level: HeadingLevel;
  panelId: string;
  isOpen: boolean;
  text: ReactNode;
  children: ReactNode;
}

function HeadingShape({ level, panelId, isOpen, text, children }: HeadingShapeProps): ReactElement {
  const Heading = `h${level}` as const;
  return (
    <>
      <Heading>
        <button type="button" {...getToggleAttributes(panelId)} aria-expanded={isOpen}>
          {text}
        </button>
      </Heading>
      {/* NOTE: React 19 writes `hidden` as a boolean whatever string it
          gets, so the server HTML carries plain `hidden`. The element turns
          it into `until-found` when it upgrades; React hydrates `hidden` by
          presence only, so that logs no mismatch. */}
      <div id={panelId} hidden={!isOpen}>
        {children}
      </div>
    </>
  );
}

function renderSummary(summary: DisclosureSummary, openSummary: DisclosureSummary | undefined): ReactNode {
  if (openSummary === undefined) return summary;
  return (
    <>
      <span data-artui-when="closed">{summary}</span>
      <span data-artui-when="open">{openSummary}</span>
    </>
  );
}

// NOTE: @types/react has no `command`/`commandfor` yet. React passes unknown
// lowercase attributes through unchanged.
function getToggleAttributes(panelId: string): ButtonHTMLAttributes<HTMLButtonElement> {
  return { commandfor: panelId, command: '--toggle' } as ButtonHTMLAttributes<HTMLButtonElement>;
}
