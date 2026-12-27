/**
 * Styles for the toaster's shadow root. A page stylesheet cannot reach into
 * a shadow root, so the element adopts this sheet itself; the `--artui-*`
 * tokens still apply because custom properties inherit across the boundary.
 * Page CSS reaches the toasts through `artui-toaster::part(toast | icon |
 * title | description | action | close | timer)`.
 *
 * The font sizes and the greatest width are tokens with their default at the point of use, so they
 * can be set on any ancestor of the toaster.
 */

import { VISUALLY_HIDDEN } from '../../lib/visually-hidden';

export const TOAST_STYLES = `
.artui-visually-hidden {
  ${VISUALLY_HIDDEN}
}

/* The user-agent popover style centres a bordered Canvas box; the toaster is a bare stack in a corner. */
.artui-toast-container {
  --_shift: -0.25rem;
  position: fixed;
  inset: auto;
  inset-block-start: 0.25rem;
  inset-inline-end: 0.25rem;
  margin: 0;
  border: 0;
  /* Room for the toast shadows and focus rings inside the scroll box. */
  padding: 0.5rem;
  max-block-size: calc(100dvh - 0.5rem);
  overflow-y: auto;
  background: transparent;
  color: inherit;
  pointer-events: none;
}

:host([position="top-left"]) .artui-toast-container {
  inset: 0.25rem auto auto 0.25rem;
}

:host([position="top-center"]) .artui-toast-container {
  inset: 0.25rem 0 auto;
  margin-inline: auto;
}

:host([position="top-right"]) .artui-toast-container {
  inset: 0.25rem 0.25rem auto auto;
}

:host([position="bottom-left"]) .artui-toast-container {
  inset: auto auto 0.25rem 0.25rem;
}

:host([position="bottom-center"]) .artui-toast-container {
  inset: auto 0 0.25rem;
  margin-inline: auto;
}

:host([position="bottom-right"]) .artui-toast-container {
  inset: auto 0.25rem 0.25rem auto;
}

:host([position^="bottom"]) .artui-toast-container {
  --_shift: 0.25rem;
}

/* The newest toast sits nearest the edge the stack grows from. */
.artui-toast-region {
  display: flex;
  flex-direction: column-reverse;
  gap: 0.375rem;
  min-inline-size: min(18rem, 100vw - 1.5rem);
  max-inline-size: min(var(--artui-toast-max-inline-size, 22rem), 100vw - 1.5rem);
  margin: 0;
  padding: 0;
  list-style: none;
}

:host([position^="bottom"]) .artui-toast-region {
  flex-direction: column;
}

/* Neutral card with a 3px start border coloured by the toast type. Items
   line up on the title's line, not on the middle of a toast of three lines:
   --_row is the height of a button, and the icon and title centre on it. */
.artui-toast {
  --_row: 24px;
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 0.5rem;
  padding: 0.5rem 0.5rem 0.5rem 0.625rem;
  border: 1px solid var(--artui-border);
  border-inline-start: 3px solid var(--_accent, var(--artui-border));
  border-radius: var(--artui-radius);
  box-shadow: var(--artui-shadow);
  background: var(--artui-bg);
  color: var(--artui-fg);
  font-size: var(--artui-toast-font-size, 0.8125rem);
  line-height: 1.35;
  pointer-events: auto;
  transition: opacity 180ms ease, translate 180ms ease;
}

@starting-style {
  .artui-toast {
    opacity: 0;
    translate: 0 var(--_shift);
  }
}

.artui-toast[data-artui-toast-state="leaving"] {
  opacity: 0;
  translate: 0 var(--_shift);
  pointer-events: none;
}

.artui-toast--info    { --_accent: var(--artui-color-info); }
.artui-toast--success { --_accent: var(--artui-color-success); }
.artui-toast--warning { --_accent: var(--artui-color-warning); }
.artui-toast--error   { --_accent: var(--artui-color-error); }

.artui-toast__icon {
  display: inline-flex;
  flex-shrink: 0;
  min-block-size: var(--_row);
  align-items: center;
  justify-content: center;
  color: var(--_accent, currentColor);
}

.artui-toast__body {
  flex: 1;
  min-inline-size: 0;
  padding-block-start: max(0px, (var(--_row) - 1lh) / 2);
  overflow-wrap: anywhere;
}

.artui-toast__title {
  margin: 0;
  font-weight: 500;
}

.artui-toast__description {
  margin: 0.125rem 0 0;
  color: var(--artui-fg-muted);
  font-size: var(--artui-toast-description-font-size, 0.75rem);
}

.artui-toast__action,
.artui-toast__close {
  all: unset;
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  /* WCAG 2.5.8 asks 24px; a finger gets 44px (2.5.5). */
  min-inline-size: 24px;
  min-block-size: 24px;
  box-sizing: border-box;
  border-radius: 0.25rem;
  color: var(--artui-fg-muted);
  font-size: var(--artui-toast-button-font-size, 0.75rem);
  font-weight: 500;
  line-height: 1;
  cursor: pointer;
  transition: background 120ms ease;
}

/* Outline, not box-shadow, so the ring survives Windows High Contrast Mode.
   :focus, not :focus-visible: Alt+T moves focus here, and browsers count a
   key pressed with Alt as no keyboard use, so :focus-visible stays off. */
.artui-toast__action:focus,
.artui-toast__close:focus {
  outline: var(--artui-focus-ring);
  outline-offset: 1px;
}

@media (pointer: coarse) {
  .artui-toast {
    --_row: 44px;
  }

  .artui-toast__action,
  .artui-toast__close {
    min-inline-size: 44px;
    min-block-size: 44px;
  }
}

.artui-toast__action {
  padding: 0.3125rem 0.5rem;
  background: var(--artui-hover-bg);
}

.artui-toast__close {
  padding: 0.375rem;
}

/* The bar along the bottom edge that shows the time left. The track clips it to
   the corners, so the toast itself need not clip the focus rings. */
.artui-toast__timer-track {
  position: absolute;
  inset: 0;
  overflow: hidden;
  border-radius: inherit;
  pointer-events: none;
}

.artui-toast__timer {
  position: absolute;
  inset-inline: 0;
  inset-block-end: 0;
  block-size: 3px;
  background: var(--_accent, currentColor);
  transform-origin: left;
}

.artui-toast__timer:dir(rtl) {
  transform-origin: right;
}

@media (hover: hover) {
  .artui-toast__action:hover {
    color: inherit;
  }

  .artui-toast__close:hover {
    background: var(--artui-hover-bg);
    color: inherit;
  }
}

/* System colours drop the action's background, which is its only edge. */
@media (forced-colors: active) {
  .artui-toast__action {
    border: 1px solid ButtonText;
  }

  .artui-toast__timer {
    background: CanvasText;
  }
}

/* Development only: the host carries data-artui-error while a misused toast
   is on screen. A fixed red, like the overlay in dev-report.css, so a theme
   that recolours --artui-color-error does not recolour the warning. */
:host([data-artui-error]) .artui-toast[data-artui-misused] {
  outline: 3px solid oklch(0.55 0.2 27);
  outline-offset: 2px;
}

@media (prefers-reduced-motion: reduce) {
  .artui-toast {
    transition: none;
  }

  .artui-toast[data-artui-toast-state="leaving"] {
    display: none;
  }

  /* Timers do not run here, so there is no time left to show. */
  .artui-toast__timer {
    display: none;
  }
}
`;
