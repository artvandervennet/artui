import { createElement } from 'react';

import { withClassName } from '../../../lib/class-name';

import '../button-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ButtonText } from '../button-element';

// Exactly one name source. An icon is required where there is no visible text.
type ButtonNameProps<T extends string> =
  | { children: ButtonText<T>; 'aria-label'?: never; 'aria-labelledby'?: never; icon?: ReactNode }
  | { 'aria-label': ButtonText<T>; children?: never; 'aria-labelledby'?: never; icon: ReactNode }
  | { 'aria-labelledby': string; children?: never; 'aria-label'?: never; icon: ReactNode };

type ButtonOwnProps = {
  /** Default "button", so a button in a form never submits by accident. */
  type?: 'button' | 'submit' | 'reset';
  /** The app is busy with the last press: the button keeps focus and its size, shows a spinner and ignores presses. */
  pending?: boolean;
  /** Said once when pending begins; without it nothing is said. Set it when the wait is worth telling, such as "Saving draft". */
  pendingLabel?: AccessibleText;
  /** Native disabled: the button leaves the tab order. */
  disabled?: boolean;
  /** With disabled: aria-disabled instead, so the button stays in the tab order and can explain itself. */
  focusableWhenDisabled?: boolean;
  /** Class on the `<button>`. */
  className?: string;
  /** The `<button>`. */
  ref?: Ref<HTMLButtonElement>;
};

// JSX skips the excess-property check for hyphenated names, so the owned
// aria attributes are refused by name.
type ButtonAttributes = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  keyof ButtonOwnProps | 'children' | 'aria-label' | 'aria-labelledby' | 'aria-disabled' | 'aria-pressed' | 'role'
> & {
  'aria-disabled'?: never;
  'aria-pressed'?: never;
};

export type ButtonProps<T extends string = string> = ButtonOwnProps & ButtonNameProps<T> & ButtonAttributes;

/**
 * React layer for `<artui-button>`: a native button. It renders the element
 * and the button, so the server HTML is complete, and turns the naming rule
 * into compile errors: text, aria-label or aria-labelledby, exactly one, an
 * icon where there is no text, and no placeholder such as "icon" or
 * "Click here". Other props go to the `<button>`.
 *
 *   <Button type="submit" pending={isSaving}>Save</Button>
 *   <Button aria-label="Delete list" icon={<TrashIcon />} onClick={remove} />
 *
 * While `pending`, or `disabled` with `focusableWhenDisabled`, the button
 * says aria-disabled and the element stops every press before onClick.
 */
export function Button<const T extends string>(props: ButtonProps<T>): ReactElement {
  const {
    type = 'button',
    pending = false,
    pendingLabel,
    disabled = false,
    focusableWhenDisabled = false,
    className,
    ref,
    icon,
    children,
    ...buttonProps
  } = props as ButtonOwnProps & ButtonAttributes & { icon?: ReactNode; children?: string };
  const isSoftDisabled = disabled && focusableWhenDisabled;

  return createElement(
    'artui-button',
    { pending, 'pending-label': pendingLabel },
    <button
      {...buttonProps}
      ref={ref}
      type={type}
      className={withClassName('artui-button', className)}
      disabled={disabled && !focusableWhenDisabled}
      aria-disabled={pending || isSoftDisabled || undefined}
    >
      {icon ? (
        <span className="artui-button-icon" data-artui-icon="" aria-hidden="true">
          {icon}
        </span>
      ) : null}
      {children}
    </button>,
  );
}
