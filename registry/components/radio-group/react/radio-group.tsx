import { createContext, createElement, useEffect, useId, useRef, useState } from 'react';

import { useRequiredContext } from '../../../lib/use-required-context';
import { withClassName } from '../../../lib/class-name';

import { DEFAULT_RADIO_GROUP_REQUIRED_MESSAGE } from '../radio-group-element';
import '../radio-group-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';

/** The group's name: a visible legend, or the id of a heading outside it. */
type RadioGroupNameProps<L extends string> =
  | { legend: AccessibleText<L>; 'aria-labelledby'?: never }
  | { legend?: never; 'aria-labelledby': string };

/** Controlled with `value` and `onValueChange` together, or uncontrolled. */
type RadioGroupValueProps =
  | { value: string; onValueChange: (value: string) => void; defaultValue?: never }
  | { value?: never; onValueChange?: (value: string) => void; defaultValue?: string };

export type RadioGroupProps<L extends string, M extends string = string> = RadioGroupNameProps<L> &
  RadioGroupValueProps & {
    /** Form field name every radio shares. Generated when left out. */
    name?: string;
    /** Help text below the legend, read with the group. */
    hint?: string;
    /** Ids of more elements that describe the group. */
    'aria-describedby'?: string;
    /** One option must be chosen before the form submits. */
    required?: boolean;
    /** Shown when a required group is submitted with nothing chosen. Default "Choose an option." */
    requiredMessage?: AccessibleText<M>;
    /** An error that applies now, such as one from the server. Marks the group invalid. */
    error?: string;
    /** "cards" draws each option as a bordered card that is clickable as a whole. */
    variant?: 'list' | 'cards';
    /** Lays the options out in a column (default) or a row. The keys stay the same. */
    orientation?: 'vertical' | 'horizontal';
    disabled?: boolean;
    /** Options, and anything else that belongs in the fieldset after them. */
    children: ReactNode;
    /** Class on the <artui-radio-group> host. */
    className?: string;
  };

export type RadioGroupOptionProps<C extends string | ReactElement> = {
  /** Submitted with the form, and what `onValueChange` reports. Unique in the group. */
  value: string;
  /** The option's visible name. */
  children: C & (C extends string ? AccessibleText<C> : unknown);
  /** Extra text below the name, read as the radio's description. */
  description?: string;
  /** Ids of more elements that describe this option. */
  'aria-describedby'?: string;
  disabled?: boolean;
  /** Class on the option's <label>. */
  className?: string;
};

interface RadioGroupContextValue {
  name: string;
  selected: string;
  isRequired: boolean;
  isInvalid: boolean;
  select: (value: string) => void;
}

const RadioGroupContext = createContext<RadioGroupContextValue | null>(null);

/**
 * React layer for `<artui-radio-group>`: a fieldset of native radios with a
 * legend, an optional hint and error message, in a list or as cards.
 *
 *   <RadioGroup legend="Delivery" value={delivery} onValueChange={setDelivery} required>
 *     <RadioGroup.Option value="standard" description="3 to 5 working days">Standard</RadioGroup.Option>
 *     <RadioGroup.Option value="express">Express</RadioGroup.Option>
 *   </RadioGroup>
 *
 * The layer renders the whole group, checked radio included, so the server
 * HTML works and submits before hydration. React owns `checked`; the element
 * shows the required error after a failed submit and reports misuse.
 */
export const RadioGroup = Object.assign(RadioGroupRoot, { Option: RadioGroupOption });

function RadioGroupRoot<const L extends string, const M extends string>(props: RadioGroupProps<L, M>): ReactElement {
  const {
    legend,
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    hint,
    required = false,
    requiredMessage,
    error,
    variant,
    orientation,
    disabled,
    children,
    className,
  } = props as RadioGroupProps<L, M> & { legend?: string; 'aria-labelledby'?: string };
  const id = useId();
  const [uncontrolled, setUncontrolled] = useState(props.defaultValue ?? '');
  const selected = props.value ?? uncontrolled;
  const errorText = error?.trim() ?? '';
  const hintId = `${id}hint`;
  const errorId = `${id}error`;

  const context: RadioGroupContextValue = {
    name: props.name ?? `${id}radio`,
    selected,
    isRequired: required,
    isInvalid: errorText !== '',
    select: (value) => {
      if (props.value === undefined) setUncontrolled(value);
      props.onValueChange?.(value);
    },
  };
  const descriptionIds = [hint ? hintId : undefined, describedBy, errorText ? errorId : undefined];
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  // A radio checked in the server HTML before hydration is a choice React
  // never heard of: report it, so the state matches what the user sees.
  useEffect(() => {
    const radios = fieldsetRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [];
    const checked = [...radios].find((radio) => radio.checked && radio.name === context.name);
    if (checked && checked.value !== selected) context.select(checked.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, right after hydration
  }, []);

  // suppressHydrationWarning: the element writes the host's value and
  // data-invalid, the fieldset's aria-describedby and the radios'
  // aria-invalid, and a user may act before React hydrates.
  return createElement(
    'artui-radio-group',
    {
      className,
      value: selected,
      variant: variant === 'cards' ? 'cards' : undefined,
      orientation,
      error: errorText || undefined,
      'required-message': requiredMessage,
      suppressHydrationWarning: true,
    },
    <fieldset
      ref={fieldsetRef}
      disabled={disabled}
      aria-labelledby={labelledBy}
      aria-describedby={joinIds(descriptionIds)}
      suppressHydrationWarning
    >
      {legend ? <legend className="artui-radio-group-legend">{legend}</legend> : null}
      {hint ? (
        <p id={hintId} className="artui-radio-group-hint">
          {hint}
        </p>
      ) : null}
      {required || errorText ? (
        <p id={errorId} className="artui-radio-group-error" data-artui-error-message="">
          {errorText || requiredMessage || DEFAULT_RADIO_GROUP_REQUIRED_MESSAGE}
        </p>
      ) : null}
      <RadioGroupContext.Provider value={context}>{children}</RadioGroupContext.Provider>
    </fieldset>,
  );
}

function RadioGroupOption<const C extends string | ReactElement>(props: RadioGroupOptionProps<C>): ReactElement {
  const { value, children, description, 'aria-describedby': describedBy, disabled, className } = props;
  const group = useRequiredContext(
    RadioGroupContext,
    '[artui] <RadioGroup.Option> must be rendered inside <RadioGroup>.',
  );
  const id = useId();
  const labelId = `${id}label`;
  const descriptionId = `${id}description`;

  // With a description inside the label, aria-labelledby keeps the radio's
  // name to the title and aria-describedby reads the rest as its description.
  return (
    <label className={withClassName('artui-radio-group-option', className)}>
      {/* eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-invalid is global in WAI-ARIA 1.2; "false" keeps Firefox and Safari from announcing an untouched required radio as invalid */}
      <input
        type="radio"
        name={group.name}
        value={value}
        checked={group.selected === value}
        onChange={() => group.select(value)}
        disabled={disabled}
        required={group.isRequired}
        aria-invalid={group.isInvalid ? 'true' : 'false'}
        aria-labelledby={description ? labelId : undefined}
        aria-describedby={joinIds([description ? descriptionId : undefined, describedBy])}
        suppressHydrationWarning
      />
      <span id={labelId} className="artui-radio-group-label">
        {children}
      </span>
      {description ? (
        <span id={descriptionId} className="artui-radio-group-description" data-artui-description="">
          {description}
        </span>
      ) : null}
    </label>
  );
}

function joinIds(ids: Array<string | undefined>): string | undefined {
  return ids.filter(Boolean).join(' ') || undefined;
}
