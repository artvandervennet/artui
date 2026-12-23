import { Children, Fragment, createElement, forwardRef, isValidElement, useId, useRef } from 'react';

import { useElementEvent, useOpenChange } from '../../../lib/use-element-event';

import { QUERY_CHANGE_EVENT, VALUE_CHANGE_EVENT } from '../combobox-element';

import type { InputHTMLAttributes, ReactElement, ReactNode } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { QueryChangeDetail, ValueChangeDetail } from '../combobox-element';

/** The input types a combobox can edit: text, not numbers, dates or files. */
export type ComboboxInputType = 'text' | 'search' | 'email' | 'url' | 'tel';

/** An announcement with `{count}` where the number of results goes. */
export type ResultsMessage = `${string}{count}${string}`;

// Exactly one name source is required; combinations are compile errors.
type ComboboxNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type ComboboxOwnProps = {
  /** `Combobox.Option` and `Combobox.Group` elements. */
  children?: ReactNode;
  /** The value of the accepted option (or the text, with `freeText`). Setting it sets the field. */
  value?: string;
  defaultValue?: string;
  /** Called with the new value when the user accepts an option, commits text or clears the field. */
  onValueChange?: (value: string) => void;
  /** Called with the text whenever the user changes it, never mid-composition. Load options here. */
  onQueryChange?: (query: string) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The element hides the options that do not contain the text. Leave it off when you filter yourself. */
  filter?: boolean;
  /** Any text is a value. Without it, text that names no option is invalid. */
  freeText?: boolean;
  /** Options are loading: the list is busy and shows `loadingMessage` while it is empty. */
  loading?: boolean;
  /** Render a clear button after the input. */
  clearable?: boolean;
  /** Name of the clear button. Defaults to "Clear". */
  clearLabel?: AccessibleText;
  type?: ComboboxInputType;
  /** Shown in the empty list while loading. Defaults to "Loading…". */
  loadingMessage?: AccessibleText;
  /** Shown and announced when nothing matches. Defaults to "No results.". */
  noResultsMessage?: AccessibleText;
  /** Announced when several options match. Defaults to "{count} results available.". */
  resultsMessage?: ResultsMessage;
  /** Announced when one option matches. Defaults to "1 result available.". */
  oneResultMessage?: AccessibleText;
  /** Validation message for text that names no option. Defaults to "Choose one of the suggestions.". */
  invalidMessage?: AccessibleText;
};

// The layer and the element own these; the name comes from ComboboxNameProps.
type OwnedInputAttributes =
  | 'role'
  | 'list'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-autocomplete'
  | 'aria-expanded'
  | 'aria-controls'
  | 'aria-activedescendant'
  | 'children'
  | 'dangerouslySetInnerHTML';

export type ComboboxProps = ComboboxOwnProps &
  ComboboxNameProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, keyof ComboboxOwnProps | OwnedInputAttributes>;

/** Text children name the option; rich children (a picture, a second line) need `label`. */
type OptionTextProps = { children: string; label?: AccessibleText } | { children: ReactNode; label: AccessibleText };

export type ComboboxOptionProps = OptionTextProps & {
  value: string;
  disabled?: boolean;
  className?: string;
};

export interface ComboboxGroupProps {
  /** Names the group for screen readers and shows above its options. */
  label: AccessibleText;
  children: ReactNode;
  className?: string;
}

const ComboboxRoot = forwardRef<HTMLInputElement, ComboboxProps>(function Combobox(props, ref) {
  const {
    children,
    value,
    defaultValue,
    onValueChange,
    onQueryChange,
    open,
    onOpenChange,
    filter,
    freeText,
    loading,
    clearable,
    clearLabel = 'Clear',
    type = 'text',
    loadingMessage,
    noResultsMessage,
    resultsMessage,
    oneResultMessage,
    invalidMessage,
    id,
    disabled,
    ...rest
  } = props;
  const {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...inputProps
  } = rest as typeof rest & { label?: string; 'aria-label'?: string; 'aria-labelledby'?: string };

  const uid = useId();
  const inputId = id ?? `${uid}combobox`;
  const labelId = `${uid}label`;
  const listboxId = `${uid}listbox`;
  const hostRef = useRef<HTMLElement>(null);
  useOpenChange(hostRef, onOpenChange);
  useElementEvent<CustomEvent<ValueChangeDetail>>(
    hostRef,
    VALUE_CHANGE_EVENT,
    onValueChange && ((event) => onValueChange(event.detail.value)),
  );
  useElementEvent<CustomEvent<QueryChangeDetail>>(
    hostRef,
    QUERY_CHANGE_EVENT,
    onQueryChange && ((event) => onQueryChange(event.detail.query)),
  );

  const hostValue = value ?? defaultValue;
  // The server HTML shows the text of the option the value names, so the
  // field reads right before any script runs.
  const initialText = hostValue === undefined ? undefined : (findOptionLabel(children, hostValue) ?? (freeText ? hostValue : ''));

  // suppressHydrationWarning: the element writes the open, active, busy and
  // filtered state to the host, the input, the listbox and the options.
  // The label goes inside the host, so the host stacks it above the field.
  return createElement(
    'artui-combobox',
    {
      ref: hostRef,
      suppressHydrationWarning: true,
      value: hostValue,
      open: open ? '' : undefined,
      filter: filter ? '' : undefined,
      'free-text': freeText ? '' : undefined,
      loading: loading ? '' : undefined,
      'loading-message': loadingMessage,
      'no-results-message': noResultsMessage,
      'results-message': resultsMessage,
      'one-result-message': oneResultMessage,
      'invalid-message': invalidMessage,
    },
    label ? (
      <label htmlFor={inputId} id={labelId} className="artui-combobox-label">
        {label}
      </label>
    ) : null,
    <input
      ref={ref}
      suppressHydrationWarning
      autoComplete="off"
      {...inputProps}
      id={inputId}
      type={type}
      role="combobox"
      aria-autocomplete="list"
      aria-expanded={false}
      aria-controls={listboxId}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      defaultValue={initialText}
      disabled={disabled}
    />,
    clearable ? (
      <button type="button" tabIndex={-1} aria-label={clearLabel} disabled={disabled}>
        <svg
          aria-hidden="true"
          focusable="false"
          width="16"
          height="16"
          viewBox="0 0 16 16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.75"
          strokeLinecap="round"
        >
          <path d="M4 4l8 8M12 4l-8 8" />
        </svg>
      </button>
    ) : null,
    <div
      role="listbox"
      id={listboxId}
      popover="manual"
      aria-label={ariaLabel}
      aria-labelledby={label ? labelId : ariaLabelledBy}
      suppressHydrationWarning
    >
      {children}
    </div>,
  );
});

function Option({ value, label, disabled, className, children }: ComboboxOptionProps): ReactElement {
  const id = useId();
  return (
    <div
      role="option"
      id={id}
      data-value={value}
      data-label={label}
      aria-selected={false}
      aria-disabled={disabled || undefined}
      className={className}
      suppressHydrationWarning
    >
      {children}
    </div>
  );
}

function Group({ label, children, className }: ComboboxGroupProps): ReactElement {
  return (
    <div role="group" aria-label={label} className={className} suppressHydrationWarning>
      <div aria-hidden="true" className="artui-combobox-group-label">
        {label}
      </div>
      {children}
    </div>
  );
}

function findOptionLabel(children: ReactNode, value: string): string | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode; value?: string; label?: string }>(child)) continue;
    const { props } = child;
    if (child.type === Option && props.value === value) {
      return props.label ?? (typeof props.children === 'string' ? props.children : undefined);
    }
    const nested = child.type === Group || child.type === Fragment ? findOptionLabel(props.children, value) : undefined;
    if (nested !== undefined) return nested;
  }
  return undefined;
}

/**
 * React layer for `<artui-combobox>`: an editable text field with a list of
 * suggestions. It renders the label, the input, an optional clear button and
 * the listbox with its options, so the field is complete in the server HTML,
 * and turns the element's rules into compile errors: exactly one of label,
 * aria-label or aria-labelledby, a text input type, a name on every rich
 * option and on every group, and `{count}` in `resultsMessage`. Every other
 * prop, `className` and `ref` included, goes to the `<input>`.
 *
 * @example A fixed list the element filters
 * <Combobox label="City" name="city" filter>
 *   <Combobox.Option value="bru">Brussels</Combobox.Option>
 *   <Combobox.Option value="ant">Antwerp</Combobox.Option>
 * </Combobox>
 *
 * @example Options loaded as the user types
 * <Combobox label="Person" loading={isLoading} onQueryChange={search} onValueChange={setPersonId}>
 *   {people.map((person) => (
 *     <Combobox.Option key={person.id} value={person.id} label={person.name}>
 *       <img src={person.avatar} alt="" /> {person.name} <small>{person.email}</small>
 *     </Combobox.Option>
 *   ))}
 * </Combobox>
 */
export const Combobox = Object.assign(ComboboxRoot, { Option, Group });
