import { createContext, createElement, useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { withClassName } from '../../../lib/class-name';
import { setAttribute } from '../../../lib/dom';
import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import { OPTION_GROUP_CHANGE_EVENT } from '../option-group-element';

import type { ReactElement, ReactNode, RefObject } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { OptionGroupChangeDetail } from '../option-group-element';

/** The group's name: a visible legend, or the id of a heading outside it. */
type OptionGroupNameProps<L extends string> =
  | { legend: AccessibleText<L>; 'aria-labelledby'?: never }
  | { legend?: never; 'aria-labelledby': string };

/** Controlled with `value` and `onValueChange` together, or uncontrolled. */
type OptionGroupValueProps<V, R> =
  | { value: V; onValueChange: (value: R) => void; defaultValue?: never }
  | { value?: never; onValueChange?: (value: R) => void; defaultValue?: V };

type OptionGroupSharedProps = {
  /** Form field name every input shares. Without multiple, generated when left out. */
  name?: string;
  /** Ids of more elements that describe the group. */
  'aria-describedby'?: string;
  /** An error that applies now, such as one from the server. Shown, tied to the group, and marks it invalid. */
  error?: string;
  /** "cards" draws each option as a bordered card that is clickable as a whole. */
  variant?: 'list' | 'cards';
  /** Lays the options out in a column (default) or a row. The keys stay the same. */
  orientation?: 'vertical' | 'horizontal';
  /** Disables every input through the fieldset. */
  disabled?: boolean;
  /** Options, and anything else that belongs in the fieldset after them. */
  children: ReactNode;
  /** Class on the <artui-option-group> host. */
  className?: string;
};

/** One choice, from radios. Every prop that counts boxes is a compile error here. */
type OptionGroupSingleProps<M extends string> = OptionGroupValueProps<string, string> & {
  multiple?: false;
  /** Help text below the legend, read with the group. */
  hint?: string;
  /** One option must be chosen before the form submits. */
  required?: boolean;
  /** Shown when a required group is submitted with nothing chosen. Default "Choose an option." */
  requiredMessage?: AccessibleText<M>;
  min?: never;
  max?: never;
  minMessage?: never;
  maxMessage?: never;
  selectAll?: never;
  selectAllLabel?: never;
};

// A max must be said up front (WCAG 3.3.2), and select-all would tick more
// boxes than max allows: both are compile errors.
type OptionGroupLimitProps =
  | { max: number; hint: string; selectAll?: never; selectAllLabel?: never }
  | { max?: never; hint?: string; selectAll?: boolean; selectAllLabel?: AccessibleText };

/** Several choices, from checkboxes. */
type OptionGroupMultipleProps = OptionGroupValueProps<readonly string[], string[]> &
  OptionGroupLimitProps & {
    multiple: true;
    /** At least one box must be checked before the form submits (min 1). */
    required?: boolean;
    /** Fewest boxes to check before the form submits. */
    min?: number;
    /** Shown when fewer than min are checked; `{min}` is filled in. Default "Select at least {min}." */
    minMessage?: AccessibleText;
    /** Shown when more than max are checked; `{max}` is filled in. Default "Select no more than {max}." */
    maxMessage?: AccessibleText;
    requiredMessage?: never;
  };

export type OptionGroupProps<L extends string = string, M extends string = string> = OptionGroupNameProps<L> &
  OptionGroupSharedProps &
  (OptionGroupSingleProps<M> | OptionGroupMultipleProps);

export type OptionGroupOptionProps<C extends string | ReactElement> = {
  /** Submitted with the form, and what `onValueChange` reports. Unique in the group. */
  value: string;
  /** The option's visible name. */
  children: C & (C extends string ? AccessibleText<C> : unknown);
  /** Extra text below the name, read as the input's description and kept out of its name. */
  description?: string;
  /** Ids of more elements that describe this option. */
  'aria-describedby'?: string;
  disabled?: boolean;
  /** Class on the option's <label>. */
  className?: string;
};

/** Every prop as the roots read them; the public types above keep the rules. */
interface LooseProps {
  multiple?: boolean;
  legend?: string;
  'aria-labelledby'?: string;
  'aria-describedby'?: string;
  name?: string;
  value?: string | readonly string[];
  defaultValue?: string | readonly string[];
  onValueChange?: (value: never) => void;
  hint?: string;
  error?: string;
  required?: boolean;
  requiredMessage?: string;
  min?: number;
  max?: number;
  minMessage?: string;
  maxMessage?: string;
  selectAll?: boolean;
  selectAllLabel?: string;
  variant?: 'list' | 'cards';
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}

interface OptionGroupContextValue {
  isMultiple: boolean;
  name: string | undefined;
  /** The values rendered as checked. */
  selection: readonly string[];
  isRequired: boolean;
  isInvalid: boolean;
  /** Without multiple: React owns the radios' `checked` and hears each choice here. */
  select: (value: string) => void;
}

const OptionGroupContext = createContext<OptionGroupContextValue | null>(null);

/**
 * React layer for `<artui-option-group>`: a fieldset of native radios, or
 * checkboxes with `multiple`, with a legend, an optional hint and error
 * message, in a list or as cards.
 *
 *   <OptionGroup legend="Delivery" value={delivery} onValueChange={setDelivery} required>
 *     <OptionGroup.Option value="standard" description="3 to 5 working days">Standard</OptionGroup.Option>
 *     <OptionGroup.Option value="express">Express</OptionGroup.Option>
 *   </OptionGroup>
 *
 *   <OptionGroup legend="Toppings" multiple max={2} hint="Choose up to 2." onValueChange={setToppings}>
 *     <OptionGroup.Option value="ham">Ham</OptionGroup.Option>
 *     <OptionGroup.Option value="cheese">Cheese</OptionGroup.Option>
 *   </OptionGroup>
 *
 * The layer renders the whole group, checked inputs included, so the server
 * HTML works and submits before hydration. Without `multiple`, `value` is a
 * string and React owns the radios' `checked`. With it, `value` is a list:
 * the element owns `checked` after the server HTML (select-all ticks boxes),
 * and a controlled value goes on the host as a JSON attribute, where the
 * element holds the boxes to it. Props that only work in one mode are
 * compile errors in the other.
 */
export const OptionGroup = Object.assign(OptionGroupRoot, { Option: OptionGroupOption });

function OptionGroupRoot<const L extends string, const M extends string>(props: OptionGroupProps<L, M>): ReactElement {
  const loose = props as LooseProps;
  // Two components, so switching the mode remounts the group instead of
  // carrying one mode's state into the other.
  return loose.multiple === true ? <MultipleGroup {...loose} /> : <SingleGroup {...loose} />;
}

function SingleGroup(props: LooseProps): ReactElement {
  const id = useId();
  const [uncontrolled, setUncontrolled] = useState(typeof props.defaultValue === 'string' ? props.defaultValue : '');
  const selected = typeof props.value === 'string' ? props.value : uncontrolled;
  const onValueChange = props.onValueChange as ((value: string) => void) | undefined;
  const errorText = props.error?.trim() ?? '';
  const fieldsetRef = useRef<HTMLFieldSetElement>(null);

  const context: OptionGroupContextValue = {
    isMultiple: false,
    name: props.name ?? `${id}option`,
    selection: [selected],
    isRequired: props.required === true,
    isInvalid: errorText !== '',
    select: (value) => {
      if (props.value === undefined) setUncontrolled(value);
      onValueChange?.(value);
    },
  };

  // A radio checked in the server HTML before hydration is a choice React
  // never heard of: report it, so the state matches what the user sees.
  useEffect(() => {
    const radios = fieldsetRef.current?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [];
    const checked = [...radios].find((radio) => radio.checked && radio.name === context.name);
    if (checked && checked.value !== selected) context.select(checked.value);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, right after hydration
  }, []);

  return renderGroup(props, {
    id,
    context,
    fieldsetRef,
    hasValidationMessage: props.required === true,
    // React sets `value` as the element's property, which writes the attribute.
    host: { value: selected, 'required-message': props.requiredMessage },
  });
}

function MultipleGroup(props: LooseProps): ReactElement {
  const { value, defaultValue, required, min, max } = props;
  const onValueChange = props.onValueChange as ((value: string[]) => void) | undefined;
  const id = useId();
  const hostRef = useRef<HTMLElement>(null);
  // React reads defaultValue once, as it does for its own inputs.
  const [initialValue] = useState(() => (Array.isArray(defaultValue) ? defaultValue : []));
  const errorText = props.error?.trim() ?? '';

  // NOTE: written by hand, not passed as a prop: React sets a prop the
  // element has as a property (`value`, the list of checked values), while
  // the host attribute is what holds the boxes to a controlled value.
  const controlledValue = value === undefined ? null : JSON.stringify(value);
  useLayoutEffect(() => {
    if (hostRef.current) setAttribute(hostRef.current, 'value', controlledValue);
  }, [controlledValue]);

  useElementEvent<CustomEvent<OptionGroupChangeDetail>>(hostRef, OPTION_GROUP_CHANGE_EVENT, (event) => {
    // Render the parent's answer before the element compares the boxes
    // with the host's `value`, as React does for its own controlled inputs.
    if (onValueChange) flushSync(() => onValueChange(event.detail.value as string[]));
  });

  const context: OptionGroupContextValue = {
    isMultiple: true,
    name: props.name,
    selection: (value as readonly string[] | undefined) ?? initialValue,
    isRequired: false,
    isInvalid: errorText !== '',
    select: () => {},
  };

  return renderGroup(props, {
    id,
    context,
    hostRef,
    hasValidationMessage: required === true || min !== undefined || max !== undefined,
    selectAllLabel: props.selectAll ? (props.selectAllLabel ?? 'Select all') : undefined,
    host: {
      multiple: '',
      required: required ? '' : undefined,
      min,
      max,
      'min-message': props.minMessage,
      'max-message': props.maxMessage,
    },
  });
}

interface GroupParts {
  id: string;
  context: OptionGroupContextValue;
  host: Record<string, unknown>;
  hasValidationMessage: boolean;
  selectAllLabel?: string;
  hostRef?: RefObject<HTMLElement | null>;
  fieldsetRef?: RefObject<HTMLFieldSetElement | null>;
}

// suppressHydrationWarning: the element writes the host's value and
// data-invalid, the fieldset's aria-describedby, the inputs' aria-invalid
// and the validation message, and a user may act before React hydrates.
function renderGroup(props: LooseProps, parts: GroupParts): ReactElement {
  const { id, context } = parts;
  const errorText = props.error?.trim() ?? '';
  const hintId = `${id}hint`;
  const errorId = `${id}error`;
  const describedBy = [props.hint ? hintId : undefined, props['aria-describedby'], errorText ? errorId : undefined];

  return createElement(
    'artui-option-group',
    {
      ref: parts.hostRef,
      className: props.className,
      ...parts.host,
      variant: props.variant === 'cards' ? 'cards' : undefined,
      orientation: props.orientation,
      error: errorText || undefined,
      'data-invalid': errorText ? '' : undefined,
      suppressHydrationWarning: true,
    },
    <fieldset
      ref={parts.fieldsetRef}
      disabled={props.disabled}
      aria-labelledby={props['aria-labelledby']}
      aria-describedby={joinIds(describedBy)}
      suppressHydrationWarning
    >
      {props.legend ? <legend className="artui-option-group-legend">{props.legend}</legend> : null}
      {props.hint ? (
        <p id={hintId} className="artui-option-group-hint" data-artui-hint="">
          {props.hint}
        </p>
      ) : null}
      {errorText ? (
        <p id={errorId} className="artui-option-group-error" data-artui-error-message="">
          {errorText}
        </p>
      ) : null}
      {parts.hasValidationMessage ? (
        <p
          id={`${id}validation`}
          className="artui-option-group-error"
          data-artui-validation-message=""
          suppressHydrationWarning
        />
      ) : null}
      {parts.selectAllLabel ? (
        <label className="artui-option-group-option" data-artui-select-all="">
          <input type="checkbox" suppressHydrationWarning />
          <span className="artui-option-group-label">{parts.selectAllLabel}</span>
        </label>
      ) : null}
      <OptionGroupContext.Provider value={context}>{props.children}</OptionGroupContext.Provider>
    </fieldset>,
  );
}

function OptionGroupOption<const C extends string | ReactElement>(props: OptionGroupOptionProps<C>): ReactElement {
  const { value, children, description, 'aria-describedby': describedBy, disabled, className } = props;
  const group = useRequiredContext(OptionGroupContext, '[artui] <OptionGroup.Option> must be inside <OptionGroup>.');
  const id = useId();
  const labelId = `${id}label`;
  const descriptionId = `${id}description`;
  const isChecked = group.selection.includes(value);
  const shared = {
    name: group.name,
    value,
    disabled,
    'aria-labelledby': description ? labelId : undefined,
    'aria-describedby': joinIds([description ? descriptionId : undefined, describedBy]),
    suppressHydrationWarning: true,
  };

  // The whole option is the label. With a description inside it,
  // aria-labelledby keeps the name to the title and aria-describedby reads
  // the rest as the description.
  return (
    <label className={withClassName('artui-option-group-option', className)}>
      {group.isMultiple ? (
        // defaultChecked, not checked: the element owns the checked state
        // after the server HTML, and React would write a controlled
        // `checked` back over select-all on every render.
        <input type="checkbox" {...shared} defaultChecked={isChecked} aria-invalid={group.isInvalid || undefined} />
      ) : (
        // eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-invalid is global in WAI-ARIA 1.2; "false" keeps Firefox and Safari from announcing an untouched required radio as invalid
        <input
          type="radio"
          {...shared}
          checked={isChecked}
          onChange={() => group.select(value)}
          required={group.isRequired}
          aria-invalid={group.isInvalid ? 'true' : 'false'}
        />
      )}
      <span id={labelId} className="artui-option-group-label">
        {children}
      </span>
      {description ? (
        <span id={descriptionId} className="artui-option-group-description" data-artui-description="">
          {description}
        </span>
      ) : null}
    </label>
  );
}

function joinIds(ids: Array<string | undefined>): string | undefined {
  return ids.filter(Boolean).join(' ') || undefined;
}
