import { createElement, useCallback, useRef } from 'react';

import { withClassName } from '../../../lib/class-name';
import { useElementEvent } from '../../../lib/use-element-event';

import '../share-element';
import { SHARE_EVENT } from '../share-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ArtuiShareElement, ShareDetail } from '../share-element';

/**
 * The button's words per state. `copy` also shows while the field to copy by
 * hand is open, and wherever a wording is missing.
 */
export type ShareWordings = {
  /** Where the browser has a share sheet. Leave it out with `copyOnly`. */
  share?: AccessibleText;
  copy: AccessibleText;
  /** For three seconds after copying. */
  copied: AccessibleText;
};

/** Decorative icons inside one wording each, such as a check mark in "copied". */
export type ShareWordingIcons = Partial<Record<keyof ShareWordings, ReactNode>>;

type NoWordings = { wordings?: never; wordingIcons?: never };

// Exactly one name source. An icon is required where there is no visible text.
type ShareNameProps =
  | ({ children: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never; icon?: ReactNode } & NoWordings)
  | {
      wordings: ShareWordings;
      wordingIcons?: ShareWordingIcons;
      children?: never;
      'aria-label'?: never;
      'aria-labelledby'?: never;
      icon?: ReactNode;
    }
  | ({ 'aria-label': AccessibleText; children?: never; 'aria-labelledby'?: never; icon: ReactNode } & NoWordings)
  | ({ 'aria-labelledby': string; children?: never; 'aria-label'?: never; icon: ReactNode } & NoWordings);

type ShareOwnProps = {
  /** The address to share; a path is on this site. Default: the canonical URL, else this page. */
  url?: string;
  /** Words that go with the link in the share sheet. */
  text?: string;
  /** A subject for the apps that have one, such as mail. */
  shareTitle?: string;
  /** Always copy, also where there is a share sheet. */
  copyOnly?: boolean;
  /** What screen readers hear after copying. Default "Link copied". */
  copiedLabel?: AccessibleText;
  /** The label of the field to copy by hand. Default "Copy this link". */
  manualLabel?: AccessibleText;
  /** Runs after the link went out, with how: "sheet", "clipboard" or "manual". */
  onShare?: (detail: ShareDetail) => void;
  /**
   * Click on the button, as a native event: it runs before the element acts,
   * so `preventDefault()` stops the press. React's own onClick runs at the
   * root, after the element has already shared.
   */
  onClick?: (event: MouseEvent) => void;
  /** Class on the button. */
  className?: string;
  /** The `<artui-share>` element, for its `share()` and `copy()`. */
  ref?: Ref<ArtuiShareElement>;
};

// Attributes the layer and the element own.
type BlockedButtonAttrs = 'type' | 'children' | 'aria-label' | 'aria-labelledby';

export type ShareProps = ShareOwnProps &
  ShareNameProps &
  Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ShareOwnProps | BlockedButtonAttrs>;

/**
 * React layer for `<artui-share>`. It renders the element and its button,
 * with every wording, so the server HTML is complete, and turns the naming
 * rules into compile errors: text, wordings, aria-label or aria-labelledby,
 * exactly one, and an icon where there is no visible text.
 *
 *   <Share url="/lists/kerst" text="Here is my wishlist." wordings={{ share: 'Share', copy: 'Copy link', copied: 'Copied' }} />
 */
export function Share(props: ShareProps): ReactElement {
  const {
    url,
    text,
    shareTitle,
    copyOnly,
    copiedLabel,
    manualLabel,
    onShare,
    onClick,
    className,
    ref,
    children,
    wordings,
    wordingIcons,
    icon,
    ...buttonProps
  } = props as ShareOwnProps & {
    children?: string;
    wordings?: ShareWordings;
    wordingIcons?: ShareWordingIcons;
    icon?: ReactNode;
  } & Omit<ButtonHTMLAttributes<HTMLButtonElement>, 'onClick'>;

  const hostRef = useRef<ArtuiShareElement | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const setHost = useCallback(
    (element: ArtuiShareElement | null) => {
      hostRef.current = element;
      if (typeof ref === 'function') ref(element);
      else if (ref) ref.current = element;
    },
    [ref],
  );

  useElementEvent<CustomEvent<ShareDetail>>(hostRef, SHARE_EVENT, onShare && ((event) => onShare(event.detail)));
  useElementEvent<MouseEvent>(buttonRef, 'click', onClick);

  // suppressHydrationWarning: the element sets data-state on the host before
  // React hydrates, from what the browser can do, which the server can't know.
  return createElement(
    'artui-share',
    {
      ref: setHost,
      suppressHydrationWarning: true,
      url,
      text,
      'share-title': shareTitle,
      'copy-only': copyOnly ? '' : undefined,
      'copied-label': copiedLabel,
      'manual-label': manualLabel,
    },
    <button {...buttonProps} ref={buttonRef} type="button" className={withClassName('artui-share-button', className)}>
      {renderIcon(icon)}
      {wordings ? (
        <span className="artui-share-wordings">
          {wordings.share ? (
            <span className="artui-share-wording" data-artui-wording="share">
              {renderIcon(wordingIcons?.share)}
              {wordings.share}
            </span>
          ) : null}
          <span className="artui-share-wording" data-artui-wording="copy">
            {renderIcon(wordingIcons?.copy)}
            {wordings.copy}
          </span>
          <span className="artui-share-wording" data-artui-wording="copied">
            {renderIcon(wordingIcons?.copied)}
            {wordings.copied}
          </span>
        </span>
      ) : (
        children
      )}
    </button>,
  );
}

function renderIcon(icon: ReactNode): ReactNode {
  if (!icon) return null;
  return (
    <span className="artui-share-icon" aria-hidden="true">
      {icon}
    </span>
  );
}
