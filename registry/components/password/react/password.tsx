import { createElement, forwardRef, useId, useRef, useState } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';

import { SHOWN_CHANGE_EVENT } from '../password-element';

import type { InputHTMLAttributes } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ShownChangeDetail } from '../password-element';

/**
 * The autocomplete values of a password field (WCAG 1.3.5): the password of
 * a sign-in form, a new one, or a one-time code. `webauthn` lets a sign-in
 * field offer passkeys too.
 */
export type PasswordAutoComplete = 'current-password' | 'current-password webauthn' | 'new-password' | 'one-time-code';

// Exactly one name source is required; combinations are compile errors.
type PasswordNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type PasswordOwnProps = {
  /** Required, so password managers and autofill know what the field holds. */
  autoComplete: PasswordAutoComplete;
  /** Name of the show/hide button. It stays the same; aria-pressed says the state. Defaults to "Show password". */
  toggleLabel?: AccessibleText;
  /** Announced when a mouse press shows the password. Defaults to "Password shown". */
  shownMessage?: AccessibleText;
  /** Announced when a mouse press hides the password. Defaults to "Password hidden". */
  hiddenMessage?: AccessibleText;
};

// The layer and the element own the type; the name comes from PasswordNameProps.
type OwnedInputAttributes = 'type' | 'aria-label' | 'aria-labelledby' | 'children' | 'dangerouslySetInnerHTML';

export type PasswordProps = PasswordOwnProps &
  PasswordNameProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, keyof PasswordOwnProps | OwnedInputAttributes>;

/**
 * React layer for `<artui-password>`. It renders the label, the password
 * input and the show/hide button, so the field is complete in the server
 * HTML, and turns the element's rules into compile errors: exactly one of
 * label, aria-label or aria-labelledby, and a password autocomplete value.
 * Every other prop, `className` and `ref` included, goes to the `<input>`.
 *
 *   <Password label="Password" autoComplete="current-password" name="password" />
 */
export const Password = forwardRef<HTMLInputElement, PasswordProps>(function Password(props, ref) {
  const { autoComplete, toggleLabel = 'Show password', shownMessage, hiddenMessage, id, disabled, ...rest } = props;
  const {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...inputProps
  } = rest as typeof rest & { label?: string; 'aria-label'?: string; 'aria-labelledby'?: string };

  const uid = useId();
  const inputId = id ?? `${uid}password`;
  const hostRef = useRef<HTMLElement>(null);
  // React writes `type` to the input on every render, so it renders the
  // state the element reports instead of a fixed "password".
  const [isShown, setIsShown] = useState(false);
  useElementEvent<CustomEvent<ShownChangeDetail>>(hostRef, SHOWN_CHANGE_EVENT, (event) =>
    setIsShown(event.detail.shown),
  );

  // suppressHydrationWarning: a press before hydration has already switched
  // the type and aria-pressed on the server HTML.
  // The label goes inside the host, so the host stacks it above the field
  // whatever layout the page puts the host in.
  return createElement(
    'artui-password',
    { ref: hostRef, 'shown-message': shownMessage, 'hidden-message': hiddenMessage },
    label ? (
      <label htmlFor={inputId} className="artui-password-label">
        {label}
      </label>
    ) : null,
    <input
      ref={ref}
      suppressHydrationWarning
      {...inputProps}
      id={inputId}
      type={isShown ? 'text' : 'password'}
      autoComplete={autoComplete}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
    />,
    <button
      suppressHydrationWarning
      type="button"
      aria-pressed={isShown}
      aria-label={toggleLabel}
      disabled={disabled}
    >
      <svg
        data-artui-icon="eye"
        aria-hidden="true"
        focusable="false"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 12c2.2-4.2 5.6-6.5 9.5-6.5s7.3 2.3 9.5 6.5c-2.2 4.2-5.6 6.5-9.5 6.5S4.7 16.2 2.5 12z" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
      <svg
        data-artui-icon="eye-off"
        aria-hidden="true"
        focusable="false"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M2.5 10.5c2.2 3.4 5.6 5.3 9.5 5.3s7.3-1.9 9.5-5.3" />
        <path d="M5.4 13.8 3.8 16M9.5 15.5l-.7 2.6M14.5 15.5l.7 2.6M18.6 13.8l1.6 2.2" />
      </svg>
    </button>,
  );
});
