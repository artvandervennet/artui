import { Children, Fragment, createElement, isValidElement, useId, useRef } from 'react';

import { useOpenChange } from '../../../lib/use-element-event';

import { LABEL_SLOT_NAME, LABEL_TOKEN } from '../select-element';

import type { ReactElement, ReactNode } from 'react';
import type { AccessibleNameFields, AccessibleNameProps, AccessibleText } from '../../../lib/a11y-types';

// Exactly one name source is required; combinations are compile errors.
type SingleAccessibleName =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type SelectSingleProps = SingleAccessibleName & {
  multiple?: false;
  children: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  name?: string;
  disabled?: boolean;
  className?: string;
};

interface SelectMultiProps {
  multiple: true;
  /** Multi mode is named by `Select.Control`. */
  label?: never;
  children: ReactNode;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onValueChange?: (value: readonly string[]) => void;
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  name?: string;
  disabled?: boolean;
}

type SelectRootProps = SelectSingleProps | SelectMultiProps;

type ControlProps = AccessibleNameProps & {
  className?: string;
  /** Placeholder shown inside the field when nothing is selected. */
  placeholder?: string;
  /** Customise each chip's remove-button accessible name. Defaults to `Remove ${label}`. */
  removeLabel?: (label: string) => string;
  /** Render a "Clear all" button when true and at least one option is selected. */
  showClearAll?: boolean;
  /** Accessible name for the clear-all button. Defaults to "Clear all selections". */
  clearAllLabel?: string;
};

interface ContentProps {
  children: ReactNode;
  className?: string;
}

interface OptionProps {
  value: string;
  children: ReactNode;
  disabled?: boolean;
  className?: string;
}

interface GroupProps {
  /** Group label: required. Becomes the `<optgroup>` label and the group's accessible name. */
  label: string;
  disabled?: boolean;
  children: ReactNode;
  className?: string;
}

function SelectRoot(props: SelectRootProps): ReactElement {
  return props.multiple === true ? <MultiRoot {...props} /> : <SingleRoot {...props} />;
}

function SingleRoot({
  children,
  value,
  defaultValue,
  onValueChange,
  name,
  disabled,
  className,
  ...nameProps
}: SelectSingleProps): ReactElement {
  const {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = nameProps as AccessibleNameFields & { label?: string };
  const selectId = useId();
  // The label goes inside the host, so the host stacks it above the select.
  return createElement(
    'artui-select',
    null,
    label ? <VisibleLabel htmlFor={selectId}>{label}</VisibleLabel> : null,
    <select
      id={label ? selectId : undefined}
      className={className}
      value={value}
      defaultValue={defaultValue}
      name={name}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      onChange={(event) => onValueChange?.(event.currentTarget.value)}
    >
      {children}
    </select>,
  );
}

function MultiRoot({
  children,
  value,
  defaultValue,
  onValueChange,
  open,
  onOpenChange,
  name,
  disabled,
}: SelectMultiProps): ReactElement {
  const hostRef = useRef<HTMLElement>(null);
  const selectId = useId();
  useOpenChange(hostRef, onOpenChange);

  const control = findPart(children, Control);
  const content = findPart(children, Content);
  const {
    children: visibleLabel,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = (control ?? {}) as AccessibleNameFields;

  // React writes a controlled value to option.selected, a property no
  // observer sees. Mirroring it on the host gives the element a mutation to
  // redraw on; the element itself reads the <select>.
  return createElement(
    'artui-select',
    {
      ref: hostRef,
      className: control?.className,
      open: open ? '' : undefined,
      // The element writes data-open itself; rendering it too keeps the
      // server HTML equal to the upgraded element, so hydration matches.
      'data-open': open ? '' : undefined,
      'data-value': value === undefined ? undefined : JSON.stringify(value),
      placeholder: control?.placeholder,
      'show-clear-all': control?.showClearAll ? '' : undefined,
      'clear-all-label': control?.clearAllLabel,
      'remove-label': control?.removeLabel?.(LABEL_TOKEN),
    },
    visibleLabel === undefined ? null : <VisibleLabel htmlFor={selectId}>{visibleLabel}</VisibleLabel>,
    <select
      multiple
      id={selectId}
      name={name}
      disabled={disabled}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      value={value}
      defaultValue={defaultValue}
      onChange={(event) =>
        onValueChange?.(Array.from(event.currentTarget.selectedOptions, (option) => option.value))
      }
    >
      {content?.children}
    </select>,
  );
}

// The slot is what the element would give a hand-written label; rendering
// it here keeps the server HTML equal to the upgraded element.
function VisibleLabel({ htmlFor, children }: { htmlFor: string; children: ReactNode }): ReactElement {
  return (
    <label htmlFor={htmlFor} slot={LABEL_SLOT_NAME} className="artui-select-label">
      {children}
    </label>
  );
}

/**
 * Multi mode: the field's name, placeholder and buttons. `<Select multiple>`
 * reads these props from its direct child, so this never renders on its own.
 */
function Control(_props: ControlProps): ReactElement {
  throw new Error('[artui] <Select.Control> must be a direct child of <Select multiple>.');
}

/** Multi mode: holds the options. `<Select multiple>` reads it like `Control`. */
function Content(_props: ContentProps): ReactElement {
  throw new Error('[artui] <Select.Content> must be a direct child of <Select multiple>.');
}

function Option({ value, children, disabled, className }: OptionProps): ReactElement {
  return (
    <option value={value} disabled={disabled} className={className}>
      {children}
    </option>
  );
}

function Group({ label, disabled, children, className }: GroupProps): ReactElement {
  return (
    <optgroup label={label} disabled={disabled} className={className}>
      {children}
    </optgroup>
  );
}

function findPart<P>(children: ReactNode, type: (props: P) => ReactElement): P | undefined {
  for (const child of Children.toArray(children)) {
    if (!isValidElement<{ children?: ReactNode }>(child)) continue;
    if (child.type === type) return child.props as P;
    const nested = child.type === Fragment ? findPart(child.props.children, type) : undefined;
    if (nested) return nested;
  }
  return undefined;
}

/**
 * React layer for `<artui-select>`. It renders the native `<select>`,
 * `<option>` and `<optgroup>` markup, so the server HTML is a working select,
 * and keeps the accessible-name rules as compile errors.
 *
 * **Single mode** (default): a styled native `<select>`. Name it with
 * exactly one of `label` (a visible `<label>` above the select),
 * `aria-label` or `aria-labelledby`.
 *
 * **Multi mode** (`multiple`): a `<select multiple>` that the element turns
 * into a field with chips, a listbox, optional clear-all and announcements.
 * The `<select>` stays the form control and holds the selection, so
 * `onValueChange` reports values in option order.
 *
 * @example Single mode
 * <Select label="Country" onValueChange={setCountry}>
 *   <Select.Option value="be">Belgium</Select.Option>
 *   <Select.Option value="nl">Netherlands</Select.Option>
 * </Select>
 *
 * @example Multi mode with groups and clear-all
 * <Select multiple defaultValue={["be"]} onValueChange={setCountries}>
 *   <Select.Control aria-label="Countries" showClearAll />
 *   <Select.Content>
 *     <Select.Group label="Benelux">
 *       <Select.Option value="be">Belgium</Select.Option>
 *       <Select.Option value="nl">Netherlands</Select.Option>
 *     </Select.Group>
 *     <Select.Option value="fr" disabled>France</Select.Option>
 *   </Select.Content>
 * </Select>
 */
export const Select = Object.assign(SelectRoot, {
  Control,
  Content,
  Option,
  Group,
});
