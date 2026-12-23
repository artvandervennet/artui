/**
 * Styles for the multi-select UI in the `<artui-select>` shadow root.
 *
 * Page stylesheets don't reach into a shadow root, so these rules can't live
 * in `select.css`. The artui tokens are custom properties and inherit across
 * the boundary, so the same tokens theme both. Consumers restyle the parts
 * with `artui-select::part(control | listbox | option | tag | tag-remove |
 * clear-all | caret | group-label)`; an option also carries the part names
 * `selected` and `disabled` in those states.
 */

import { VISUALLY_HIDDEN } from '../../lib/visually-hidden';

export const SELECT_STYLES = `
:host {
  display: block;
}

[hidden] {
  display: none !important;
}

/* Form controls take their font from the UA stylesheet, not from the host. */
button {
  font: inherit;
  color: inherit;
}

.artui-select-sr-only {
  ${VISUALLY_HIDDEN}
}

.artui-select-control {
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  gap: var(--artui-select-tag-gap);
  width: 100%;
  box-sizing: border-box;
  min-height: var(--artui-select-control-min-height);
  min-width: var(--artui-select-control-min-width);
  padding: var(--artui-select-control-padding);
  background: var(--artui-bg);
  color: var(--artui-fg);
  border: 1px solid var(--artui-control-border);
  border-radius: var(--artui-radius-sm);
  cursor: default;
  position: relative;

  &[data-disabled="true"] {
    opacity: var(--artui-disabled-opacity);
    cursor: not-allowed;
    pointer-events: none;
  }

  /* The ring sits on the whole field while the trigger has keyboard focus. */
  &:has(.artui-select-trigger:focus-visible) {
    outline: var(--artui-focus-ring);
    outline-offset: 2px;
  }
}

/* The actions come first in the DOM so the trigger is the first tab stop;
   order paints them after the field. */
.artui-select-field {
  flex: 1 1 auto;
  min-width: 0;
  /* A line high even when it holds only tags, so the field is as tall as a
     single select's and doesn't change height when the first tag comes. */
  min-height: 1lh;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--artui-select-tag-gap);
  order: 2;
}

.artui-select-actions {
  flex: 0 0 auto;
  display: flex;
  flex-wrap: nowrap;
  align-items: center;
  order: 3;
}

.artui-select-tag {
  display: inline-flex;
  align-items: center;
  gap: 2px;
  background: var(--artui-surface-2);
  border-radius: var(--artui-radius-sm);
  padding: var(--artui-select-tag-padding);
  font-size: 0.875em;
  line-height: 1.5;
}

.artui-select-tag-label {
  flex: 1;
  user-select: none;
}

.artui-select-tag-remove,
.artui-select-clear-all {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin: 0;
  background: transparent;
  border: none;
  /* 24px square at least: the target size of WCAG 2.5.8. */
  min-inline-size: 24px;
  min-block-size: 24px;
  cursor: pointer;
  line-height: 1;
  border-radius: var(--artui-radius-sm);

  &:focus-visible {
    outline: var(--artui-focus-ring);
    outline-offset: 2px;
  }

  &:disabled {
    opacity: var(--artui-disabled-opacity);
    cursor: not-allowed;
  }
}

.artui-select-tag-remove {
  padding: 0 0.375rem;

  /* Inside the tag, so the ring stays off the tag's text. */
  &:focus-visible {
    outline-offset: -2px;
  }
}

.artui-select-clear-all {
  padding: 0 0.5rem;
}

.artui-select-trigger {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-inline-size: 24px;
  min-block-size: 24px;
  background: transparent;
  border: none;
  padding: 0;
  cursor: default;

  /* The control's :has(:focus-visible) ring replaces this one. */
  &:focus-visible {
    outline: none;
  }

  &:disabled {
    cursor: not-allowed;
  }
}

.artui-select-caret {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  user-select: none;
  pointer-events: none;
  padding: 0 0.375rem;
  color: var(--artui-select-caret-color, var(--artui-fg-muted));
}

.artui-select-placeholder {
  color: var(--artui-fg-muted);
  user-select: none;
}

.artui-select-content {
  position: fixed;
  margin: 0;
  background: var(--artui-bg);
  border: 1px solid var(--artui-border);
  border-radius: var(--artui-radius-lg);
  box-shadow: var(--artui-shadow);
  padding: var(--artui-select-content-padding);
  max-height: var(--artui-select-content-max-height);
  box-sizing: border-box;
  overflow-y: auto;
  overflow-x: hidden;
  z-index: var(--artui-select-content-z, 50);
}

.artui-select-group-label {
  padding: 0.375rem 0.75rem 0.25rem;
  font-size: 0.875em;
  font-weight: 600;
  color: var(--artui-fg-muted);
  user-select: none;
}

.artui-select-option {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: var(--artui-select-option-padding);
  border-radius: var(--artui-radius-sm);
  cursor: pointer;
  user-select: none;
  text-align: start;

  @media (hover: hover) {
    &:hover:not([aria-disabled="true"]) {
      background: var(--artui-hover-bg);
    }
  }

  &:focus-visible {
    outline: var(--artui-focus-ring);
    outline-offset: -2px;
  }

  &[aria-disabled="true"] {
    opacity: var(--artui-disabled-opacity);
    cursor: not-allowed;
  }

  /* The checkmark, not only the colour, says the option is selected. */
  &[aria-selected="false"] .artui-select-option-check {
    visibility: hidden;
  }
}

.artui-select-option--selected {
  background: var(--artui-selected-bg);
}

.artui-select-option-check {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: var(--artui-select-check-width);
}

.artui-select-option-label {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

@media (prefers-reduced-motion: no-preference) {
  .artui-select-content {
    animation: artui-select-content-in 120ms ease-out;
  }

  .artui-select-tag {
    animation: artui-select-tag-in 80ms ease-out;
  }
}

@keyframes artui-select-content-in {
  from {
    opacity: 0;
    transform: translateY(-4px) scale(0.98);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

@keyframes artui-select-tag-in {
  from {
    opacity: 0;
    transform: scale(0.9);
  }
  to {
    opacity: 1;
    transform: scale(1);
  }
}

@media (forced-colors: active) {
  .artui-select-control {
    border-color: ButtonText;
    background: ButtonFace;
    color: ButtonText;
  }

  .artui-select-content {
    border-color: ButtonText;
    background: Canvas;
  }

  /* Without forced-color-adjust the text gets a Canvas backplate, and
     HighlightText on it disappears. */
  .artui-select-option--selected {
    forced-color-adjust: none;
    background: Highlight;
    color: HighlightText;
  }

  .artui-select-option--selected:focus-visible {
    outline-color: HighlightText;
  }

  .artui-select-tag {
    background: ButtonFace;
    border: 1px solid ButtonText;
  }

  .artui-select-clear-all,
  .artui-select-caret {
    color: ButtonText;
    forced-color-adjust: none;
  }
}
`;
