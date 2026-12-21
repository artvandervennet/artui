import { createElement, useEffect, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';

import { getInputMode } from '../number-field-format';
import {
  DEFAULT_DECREASE_LABEL,
  DEFAULT_INCREASE_LABEL,
  NUMBER_FIELD_CHANGE_EVENT,
  NUMBER_FIELD_MESSAGE_ATTRIBUTES,
} from '../number-field-element';

import type { InputHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { NumberFieldChangeDetail, NumberFieldValidity } from '../number-field-element';
import type { NumberFieldScale, NumberFieldValue } from '../number-field-types';

// Exactly one name source is required; combinations are compile errors.
type NumberFieldNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

// Controlled with value and onValueChange together, or uncontrolled.
type NumberFieldStateProps<V> =
  | {
      /** The number, or null for an empty field. Pass onValueChange with it. */
      value: V | null;
      /** Runs with the number as the person types or steps; null while the field is empty or not a number. */
      onValueChange: (value: number | null) => void;
      defaultValue?: never;
    }
  | {
      value?: never;
      onValueChange?: (value: number | null) => void;
      /** The number the field starts with, when the app does not hold it. */
      defaultValue?: V | null;
    };

/** Step buttons with the default names ("Decrease" and "Increase", then the label), or your own words. */
export type NumberFieldStepButtons = boolean | { decrease: AccessibleText; increase: AccessibleText };

type NumberFieldOwnProps = {
  /** Shown after the number and read with it: "kg", "€", "%". */
  unit?: string;
  /** Help text above the field, read as its description. */
  hint?: ReactNode;
  /** An error from the app, such as a server response. Wins over the field's own messages. */
  error?: string;
  /** BCP-47 tag the number is read and written in. Defaults to the browser's language. */
  locale?: string;
  /** Adds a decrease and an increase button. They stay out of the tab order: the arrow keys do the same. */
  stepButtons?: NumberFieldStepButtons;
  /** The field's own messages, translated. {min}, {max}, {step}, {lower}, {upper} and {example} are filled in. */
  messages?: Partial<Record<NumberFieldValidity, string>>;
  /** Class on `<artui-number-field>`. */
  className?: string;
  /** The `<input>`. */
  ref?: Ref<HTMLInputElement>;
};

// The layer and the element own these: the input is a text input the
// element makes a spinbutton, and the number comes from the state props.
type OwnedInputAttributes =
  | 'type'
  | 'role'
  | 'value'
  | 'defaultValue'
  | 'min'
  | 'max'
  | 'step'
  | 'inputMode'
  | 'onChange'
  | 'children'
  | 'dangerouslySetInnerHTML'
  | 'aria-label'
  | 'aria-labelledby'
  | 'className';

// JSX skips the excess-property check for hyphenated names, so the owned
// aria attributes are refused by name.
type NumberFieldInputAttributes = Omit<InputHTMLAttributes<HTMLInputElement>, keyof NumberFieldOwnProps | OwnedInputAttributes> & {
  'aria-valuenow'?: never;
  'aria-valuemin'?: never;
  'aria-valuemax'?: never;
  'aria-valuetext'?: never;
  /** Pass error instead. */
  'aria-invalid'?: never;
};

export type NumberFieldProps<
  Min extends number = number,
  Max extends number = number,
  Step extends number = number,
  Value extends number = number,
> = NumberFieldOwnProps &
  NumberFieldScale<Min, Max, Step> &
  NumberFieldNameProps &
  NumberFieldStateProps<NumberFieldValue<Min, Max, Value>> &
  NumberFieldInputAttributes;

/**
 * React layer for `<artui-number-field>`. It renders the label, hint, error
 * message, input, unit and step buttons inside the element, so the server
 * HTML is a labelled input that submits without script, and turns the
 * element's rules into compile errors where literals allow: exactly one of
 * label, aria-label or aria-labelledby, `min` above `max`, a `step` of 0 or
 * less, a starting value outside min and max. The element checks the rest.
 * Other props, `ref` included, go to the `<input>`.
 *
 *   <NumberField label="Quantity" name="quantity" min={1} max={10} defaultValue={1} stepButtons />
 */
export function NumberField<
  const Min extends number,
  const Max extends number,
  const Step extends number,
  const Value extends number,
>(props: NumberFieldProps<Min, Max, Step, Value>): ReactElement {
  const {
    min,
    max,
    step,
    largeStep,
    unit,
    hint,
    error,
    locale,
    stepButtons = false,
    messages,
    className,
    ref,
    value,
    onValueChange,
    defaultValue,
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    'aria-describedby': ariaDescribedBy,
    id,
    disabled,
    readOnly,
    ...inputProps
  } = props as NumberFieldOwnProps &
    NumberFieldInputAttributes & {
      min?: number;
      max?: number;
      step?: number;
      largeStep?: number;
      value?: number | null;
      onValueChange?: (value: number | null) => void;
      defaultValue?: number | null;
      label?: string;
      'aria-label'?: string;
      'aria-labelledby'?: string;
    };

  const uid = useId();
  const inputId = id ?? `${uid}input`;
  const labelId = `${uid}label`;
  const hintId = `${uid}hint`;
  const errorId = `${uid}error`;
  const unitId = `${uid}unit`;
  const hostRef = useRef<HTMLElement>(null);
  // The input keeps the number it started with as its default, so a form
  // reset goes back to it; later numbers reach it through the host's `value`.
  const initialValue = useRef(value ?? defaultValue ?? null).current;
  const errorText = error?.trim() ? error : undefined;

  useElementEvent<CustomEvent<NumberFieldChangeDetail>>(hostRef, NUMBER_FIELD_CHANGE_EVENT, (event) =>
    onValueChange?.(event.detail.value),
  );

  // React keeps text typed before hydration in the DOM but not in the app's
  // state. Tell the app instead. React sets a controlled `value` on the host
  // before effects run, and the host keeps text that reads as it, so after
  // hydration the two only differ in that case.
  useEffect(() => {
    const host = hostRef.current as (HTMLElement & { value: number | null }) | null;
    if (host && value !== undefined && host.value !== value) onValueChange?.(host.value);
  }, [value, onValueChange]);

  const buttonLabels =
    stepButtons === true ? { decrease: DEFAULT_DECREASE_LABEL, increase: DEFAULT_INCREASE_LABEL } : stepButtons || null;
  // "Decrease Quantity": the button's own word, then the field's name, so two
  // number fields on one page never have buttons with the same name.
  const renderButton = (kind: 'decrement' | 'increment', word: string, icon: ReactNode): ReactNode => {
    const buttonId = `${uid}${kind}`;
    const nameProps =
      ariaLabel !== undefined
        ? { 'aria-label': `${word} ${ariaLabel}` }
        : { 'aria-label': word, 'aria-labelledby': `${buttonId} ${ariaLabelledBy ?? labelId}` };
    return (
      <button
        suppressHydrationWarning
        type="button"
        id={buttonId}
        tabIndex={-1}
        aria-controls={inputId}
        disabled={disabled}
        {...{ [`data-artui-${kind}`]: '' }}
        {...nameProps}
      >
        {icon}
      </button>
    );
  };

  const hostAttributes: Record<string, unknown> = {
    ref: hostRef,
    className,
    min,
    max,
    step,
    'large-step': largeStep,
    locale,
    error: errorText,
    // Controlled: React sets the host's `value` property, which writes a
    // changed number to the input; the server HTML carries it as an attribute.
    value,
  };
  for (const [flag, attribute] of Object.entries(NUMBER_FIELD_MESSAGE_ATTRIBUTES)) {
    hostAttributes[attribute] = messages?.[flag as NumberFieldValidity];
  }

  // suppressHydrationWarning: the element writes the number in the locale,
  // the spinbutton attributes and the disabled state of the buttons, which
  // can happen before hydration.
  return createElement(
    'artui-number-field',
    hostAttributes,
    label ? (
      <label id={labelId} htmlFor={inputId}>
        {label}
      </label>
    ) : null,
    hint ? (
      <p id={hintId} data-artui-hint="">
        {hint}
      </p>
    ) : null,
    // Before the input, so it is read on the way to the field, not after it.
    <p id={errorId} data-artui-error-message="">
      {errorText}
    </p>,
    buttonLabels ? renderButton('decrement', buttonLabels.decrease, MINUS) : null,
    <input
      suppressHydrationWarning
      {...inputProps}
      ref={ref}
      id={inputId}
      type="text"
      inputMode={getInputMode(min, step ?? 1)}
      autoComplete={inputProps.autoComplete ?? 'off'}
      defaultValue={initialValue === null ? '' : String(initialValue)}
      disabled={disabled}
      readOnly={readOnly}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={
        [
          ariaDescribedBy,
          hint ? hintId : null,
          unit && initialValue === null ? unitId : null,
          errorText ? errorId : null,
        ]
          .filter(Boolean)
          .join(' ') || undefined
      }
      aria-invalid={errorText ? 'true' : 'false'}
    />,
    unit ? (
      <span id={unitId} data-artui-unit="" aria-hidden="true">
        {unit}
      </span>
    ) : null,
    buttonLabels ? renderButton('increment', buttonLabels.increase, PLUS) : null,
  );
}

const MINUS = (
  <svg
    aria-hidden="true"
    focusable="false"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M3 8h10" />
  </svg>
);

const PLUS = (
  <svg
    aria-hidden="true"
    focusable="false"
    width="16"
    height="16"
    viewBox="0 0 16 16"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
  >
    <path d="M3 8h10M8 3v10" />
  </svg>
);
