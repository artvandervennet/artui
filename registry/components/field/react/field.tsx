import { createElement, useEffect, useId, useState } from 'react';

import { HYDRATING_ATTRIBUTE, VALIDATION_ATTRIBUTE, VALIDITY_MESSAGE_ATTRIBUTES, getWordingStyle } from '../field-element';

import type { CSSProperties, ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ValidityFlag } from '../field-element';

/**
 * What a function child spreads on its control so the server HTML is
 * complete: the id the label points at, the label's id for components that
 * need `aria-labelledby` (Password, Datepicker, Select), the hint and error
 * ids, and the error state.
 */
export interface FieldControlProps {
  id: string;
  'aria-labelledby': string;
  'aria-describedby': string | undefined;
  'aria-invalid': 'true' | 'false';
}

export interface FieldProps<L extends string = string> {
  /** The visible label, rendered as a `<label>` inside the host. Required, and not "" or a placeholder word. */
  label: AccessibleText<L>;
  /** Help text between the label and the control, listed in its aria-describedby. */
  hint?: ReactNode;
  /** An error from the app, such as a server response. Wins over a validation message. */
  error?: string;
  /** Show the control's own validation messages (required, type, pattern…) instead of the browser bubble. */
  validate?: boolean;
  /** Messages per failed check, so they can be translated and say how to fix the problem. */
  messages?: Partial<Record<ValidityFlag, AccessibleText>>;
  /** Which fields carry a mark: required ones (an asterisk, the default), optional ones, or none. */
  marker?: 'required' | 'optional' | 'none';
  /** The mark after a required field's label. Hidden from screen readers. Defaults to "*". */
  requiredMark?: AccessibleText;
  /** The text after an optional field's label with marker="optional". Defaults to "(optional)". */
  optionalText?: AccessibleText;
  /** What screen readers say for the mark before an error. Defaults to "Error:". */
  errorLabel?: AccessibleText;
  /** Show a count against the control's maxLength. */
  counter?: boolean;
  /** The visible count, with {count}, {max} and {remaining}. Defaults to "{count}/{max}". */
  counterText?: string;
  /** Announced near and at the limit, with the same tokens. Defaults to "{remaining} characters left". */
  counterMessage?: string;
  /** Id of the control. Defaults to a generated one. */
  id?: string;
  /** Class on the host. */
  className?: string;
  /**
   * The control: a node, which the element wires up after hydration, or a
   * function that spreads the ids on it, so they are in the server HTML too.
   */
  children: ReactNode | ((control: FieldControlProps) => ReactNode);
}

/**
 * React layer for `<artui-field>`. It renders the label, the hint and the
 * error message inside the host, in that order above the control, which is
 * the child. A label is a
 * compile-time requirement.
 *
 *   <Field label="Email" hint="We only use it for the receipt." error={errors.email} validate>
 *     <input type="email" name="email" autoComplete="email" required />
 *   </Field>
 *
 * The element connects the child it did not render. Until the field has
 * hydrated it leaves the child alone, so React finds the server HTML as it
 * rendered it. A function child gets the ids as props instead, which also
 * names Password, Datepicker and Select through `aria-labelledby`:
 *
 *   <Field label="Password">{(control) => <Password {...control} autoComplete="current-password" />}</Field>
 */
export function Field<L extends string>(props: FieldProps<L>): ReactElement {
  const {
    label,
    hint,
    error,
    validate,
    messages = {},
    marker,
    requiredMark,
    optionalText,
    errorLabel,
    counter,
    counterText,
    counterMessage,
    id,
    className,
    children,
  } = props;

  const uid = useId();
  const controlId = id ?? `${uid}control`;
  const labelId = `${uid}label`;
  const hintId = `${uid}hint`;
  const errorId = `${uid}error`;
  const errorText = error?.trim() ? error : undefined;

  const [isHydrating, setIsHydrating] = useState(true);
  useEffect(() => setIsHydrating(false), []);

  const control: FieldControlProps = {
    id: controlId,
    'aria-labelledby': labelId,
    'aria-describedby': [hint ? hintId : null, errorText ? errorId : null].filter(Boolean).join(' ') || undefined,
    'aria-invalid': errorText ? 'true' : 'false',
  };

  const messageAttributes = Object.fromEntries(
    Object.entries(messages).map(([flag, message]) => [VALIDITY_MESSAGE_ATTRIBUTES[flag as ValidityFlag], message]),
  );

  return createElement(
    'artui-field',
    {
      className,
      [VALIDATION_ATTRIBUTE]: validate ? '' : undefined,
      error: errorText,
      marker,
      counter: counter ? '' : undefined,
      'counter-text': counterText,
      'counter-message': counterMessage,
      style: getWordingStyle({ requiredMark, optionalText, errorLabel }) as CSSProperties | undefined,
      [HYDRATING_ATTRIBUTE]: isHydrating ? '' : undefined,
      ...messageAttributes,
    },
    <label id={labelId} htmlFor={controlId} className="artui-field-label">
      {label}
    </label>,
    hint ? (
      <p id={hintId} className="artui-field-hint" data-artui-hint="">
        {hint}
      </p>
    ) : null,
    <p id={errorId} className="artui-field-error" data-artui-error-message="">
      {errorText}
    </p>,
    typeof children === 'function' ? children(control) : children,
  );
}
