import { createContext, createElement, useId, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { withClassName } from '../../../lib/class-name';
import { setAttribute } from '../../../lib/dom';
import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import { CHECKBOX_GROUP_CHANGE_EVENT } from '../checkbox-group-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { CheckboxGroupChangeDetail } from '../checkbox-group-element';

/** The group's name: a visible legend, or the id of a heading outside it. */
type CheckboxGroupNameProps<L extends string> =
  | { legend: AccessibleText<L>; 'aria-labelledby'?: never }
  | { legend?: never; 'aria-labelledby': string };

// A max must be said up front (WCAG 3.3.2), and select-all would tick more
// boxes than max allows: both are compile errors.
type CheckboxGroupLimitProps =
  | { max: number; hint: string; selectAll?: never; selectAllLabel?: never }
  | { max?: never; hint?: string; selectAll?: boolean; selectAllLabel?: AccessibleText };

type CheckboxGroupBaseProps = {
  /** `CheckboxGroup.Option`s, and anything else that belongs in the fieldset after them. */
  children: ReactNode;
  /** Form field name every checkbox shares. */
  name?: string;
  /** The checked values; makes the group controlled. */
  value?: readonly string[];
  /** The values checked at first, when `value` is not given. */
  defaultValue?: readonly string[];
  /** Called with every checked value after the user changes the boxes. */
  onValueChange?: (value: string[]) => void;
  /** Ids of more elements that describe the group. */
  'aria-describedby'?: string;
  /** An error that applies now, such as one from the server. Shown and tied to the group. */
  error?: string;
  /** At least one box must be checked before the form submits. */
  required?: boolean;
  /** Fewest boxes to check before the form submits. */
  min?: number;
  /** Shown when fewer than min are checked; `{min}` is filled in. Default "Select at least {min}." */
  minMessage?: AccessibleText;
  /** Shown when more than max are checked; `{max}` is filled in. Default "Select no more than {max}." */
  maxMessage?: AccessibleText;
  /** "cards" draws each option as a bordered card that is clickable as a whole. */
  variant?: 'list' | 'cards';
  /** Lays the options out in a column (default) or a row. */
  orientation?: 'vertical' | 'horizontal';
  /** Disables every checkbox through the fieldset. */
  disabled?: boolean;
  /** Class on the <artui-checkbox-group> host. */
  className?: string;
};

export type CheckboxGroupProps<L extends string = string> = CheckboxGroupBaseProps &
  CheckboxGroupNameProps<L> &
  CheckboxGroupLimitProps;

export type CheckboxGroupOptionProps<C extends string | ReactElement> = {
  /** Submitted with the form, and listed in the group's value. Unique in the group. */
  value: string;
  /** The option's visible name. */
  children: C & (C extends string ? AccessibleText<C> : unknown);
  /** Extra text below the name, read as the checkbox's description and kept out of its name. */
  description?: string;
  /** Ids of more elements that describe this option. */
  'aria-describedby'?: string;
  disabled?: boolean;
  /** Class on the option's <label>. */
  className?: string;
};

interface CheckboxGroupContextValue {
  name: string | undefined;
  /** The values rendered as checked: the controlled value, or the default one. */
  selection: readonly string[];
  isInvalid: boolean;
}

const CheckboxGroupContext = createContext<CheckboxGroupContextValue | null>(null);

/**
 * React layer for `<artui-checkbox-group>`: a fieldset of native checkboxes
 * with a legend, an optional hint, error message and select-all checkbox, in
 * a list or as cards.
 *
 *   <CheckboxGroup legend="Toppings" name="toppings" max={2} hint="Choose up to 2." onValueChange={setToppings}>
 *     <CheckboxGroup.Option value="ham" description="From the farm">Ham</CheckboxGroup.Option>
 *     <CheckboxGroup.Option value="cheese">Cheese</CheckboxGroup.Option>
 *   </CheckboxGroup>
 *
 * The layer renders the whole group, checked boxes included, so the server
 * HTML works and submits before hydration. The element owns `checked` after
 * that: it ticks boxes for select-all, and a controlled `value` goes on the
 * host as a JSON attribute, where the element holds the boxes to it.
 */
export const CheckboxGroup = Object.assign(CheckboxGroupRoot, { Option: CheckboxGroupOption });

function CheckboxGroupRoot<const L extends string>(props: CheckboxGroupProps<L>): ReactElement {
  const {
    'aria-labelledby': labelledBy,
    'aria-describedby': describedBy,
    children,
    name,
    value,
    defaultValue,
    onValueChange,
    error,
    required,
    min,
    minMessage,
    maxMessage,
    variant,
    orientation,
    disabled,
    className,
  } = props;
  const { legend, max, hint, selectAll, selectAllLabel = 'Select all' } = props as {
    legend?: string;
    max?: number;
    hint?: string;
    selectAll?: boolean;
    selectAllLabel?: string;
  };

  const id = useId();
  const hostRef = useRef<HTMLElement>(null);
  // React reads defaultValue once, as it does for its own inputs.
  const [initialValue] = useState(() => defaultValue ?? []);
  const errorText = error?.trim() ?? '';
  const hintId = `${id}hint`;
  const errorId = `${id}error`;
  const hasLimit = required === true || min !== undefined || max !== undefined;

  // NOTE: written by hand, not passed as a prop: React sets a prop the
  // element has as a property (`value`, the list of checked values), while
  // the host attribute is what holds the boxes to a controlled value.
  const controlledValue = value === undefined ? null : JSON.stringify(value);
  useLayoutEffect(() => {
    if (hostRef.current) setAttribute(hostRef.current, 'value', controlledValue);
  }, [controlledValue]);

  useElementEvent<CustomEvent<CheckboxGroupChangeDetail>>(hostRef, CHECKBOX_GROUP_CHANGE_EVENT, (event) => {
    // Render the parent's answer before the element compares the boxes
    // with the host's `value`, as React does for its own controlled inputs.
    if (onValueChange) flushSync(() => onValueChange(event.detail.value));
  });

  const context: CheckboxGroupContextValue = { name, selection: value ?? initialValue, isInvalid: errorText !== '' };
  const descriptionIds = [hint ? hintId : undefined, describedBy, errorText ? errorId : undefined];

  // suppressHydrationWarning: the element may write data-invalid,
  // aria-describedby and the validation message before React hydrates.
  return createElement(
    'artui-checkbox-group',
    {
      ref: hostRef,
      className,
      required: required ? '' : undefined,
      min,
      max,
      'min-message': minMessage,
      'max-message': maxMessage,
      variant: variant === 'cards' ? 'cards' : undefined,
      orientation,
      'data-invalid': errorText ? '' : undefined,
      suppressHydrationWarning: true,
    },
    <fieldset
      suppressHydrationWarning
      disabled={disabled}
      aria-labelledby={labelledBy}
      aria-describedby={joinIds(descriptionIds)}
    >
      {legend ? <legend className="artui-checkbox-group-legend">{legend}</legend> : null}
      {hint ? (
        <p id={hintId} className="artui-checkbox-group-hint" data-artui-hint="">
          {hint}
        </p>
      ) : null}
      {errorText ? (
        <p id={errorId} className="artui-checkbox-group-error" data-artui-error-message="">
          {errorText}
        </p>
      ) : null}
      {hasLimit ? (
        <p
          id={`${id}validation`}
          className="artui-checkbox-group-error"
          data-artui-validation-message=""
          suppressHydrationWarning
        />
      ) : null}
      {selectAll ? (
        <label className="artui-checkbox-group-option" data-artui-select-all="">
          <input type="checkbox" suppressHydrationWarning />
          <span className="artui-checkbox-group-label">{selectAllLabel}</span>
        </label>
      ) : null}
      <CheckboxGroupContext.Provider value={context}>{children}</CheckboxGroupContext.Provider>
    </fieldset>,
  );
}

function CheckboxGroupOption<const C extends string | ReactElement>(props: CheckboxGroupOptionProps<C>): ReactElement {
  const { value, children, description, 'aria-describedby': describedBy, disabled, className } = props;
  const group = useRequiredContext(
    CheckboxGroupContext,
    '[artui] <CheckboxGroup.Option> must be inside a <CheckboxGroup>.',
  );
  const id = useId();
  const labelId = `${id}label`;
  const descriptionId = `${id}description`;

  // The whole option is the label. With a description inside it,
  // aria-labelledby keeps the name to the title and aria-describedby reads
  // the rest as the description. defaultChecked, not checked: the element
  // owns the checked state after the server HTML, and React would write a
  // controlled `checked` back over select-all on every render.
  return (
    <label className={withClassName('artui-checkbox-group-option', className)}>
      <input
        suppressHydrationWarning
        type="checkbox"
        name={group.name}
        value={value}
        defaultChecked={group.selection.includes(value)}
        disabled={disabled}
        aria-invalid={group.isInvalid || undefined}
        aria-labelledby={description ? labelId : undefined}
        aria-describedby={joinIds([description ? descriptionId : undefined, describedBy])}
      />
      <span id={labelId} className="artui-checkbox-group-label">
        {children}
      </span>
      {description ? (
        <span id={descriptionId} className="artui-checkbox-group-description" data-artui-description="">
          {description}
        </span>
      ) : null}
    </label>
  );
}

function joinIds(ids: Array<string | undefined>): string | undefined {
  return ids.filter(Boolean).join(' ') || undefined;
}
