import { createElement, forwardRef, useCallback, useEffect, useId, useRef } from 'react';

import '../switch-element';

import type { ChangeEvent, InputHTMLAttributes } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';

// Exactly one name source is required; combinations are compile errors.
type SwitchNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

// Controlled with checked and onCheckedChange together, or uncontrolled.
type SwitchStateProps =
  | {
      /** Whether the switch is on. Pass onCheckedChange with it. */
      checked: boolean;
      /** Runs with the new state when the person switches it. */
      onCheckedChange: (checked: boolean) => void;
      defaultChecked?: never;
    }
  | {
      checked?: never;
      onCheckedChange?: (checked: boolean) => void;
      /** Whether the switch starts on, when the app does not hold the state. */
      defaultChecked?: boolean;
    };

/** The words shown after the switch: "On" and "Off" with `true`, or your own. */
export type SwitchStateText = boolean | { on: AccessibleText; off: AccessibleText };

type SwitchOwnProps = {
  /**
   * While true the switch is aria-busy and ignores presses, but stays
   * focusable: set it while a change is being saved.
   */
  pending?: boolean;
  /** Shows the state in words after the switch. Screen readers skip them. */
  stateText?: SwitchStateText;
  /** The browser reads the state from checked. */
  'aria-checked'?: never;
  /** Set pending instead. */
  'aria-busy'?: never;
};

// The layer and the element own these: the type and role make it a switch,
// the state comes from SwitchStateProps.
type OwnedInputAttributes =
  | 'type'
  | 'role'
  | 'checked'
  | 'defaultChecked'
  | 'aria-label'
  | 'aria-labelledby'
  | 'children'
  | 'dangerouslySetInnerHTML';

export type SwitchProps = SwitchOwnProps &
  SwitchNameProps &
  SwitchStateProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, keyof SwitchOwnProps | OwnedInputAttributes>;

/**
 * React layer for `<artui-switch>`. It renders the label and an
 * `<input type="checkbox" role="switch">`, so the switch works in the server
 * HTML, and turns the element's rules into compile errors: exactly one of
 * label, aria-label or aria-labelledby, and onCheckedChange with checked.
 * Every other prop, `className` and `ref` included, goes to the `<input>`.
 *
 *   <Switch label="Notifications" checked={isOn} onCheckedChange={setIsOn} />
 */
export const Switch = forwardRef<HTMLInputElement, SwitchProps>(function Switch(props, ref) {
  const { pending = false, stateText = false, id, ...rest } = props;
  const {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    checked,
    defaultChecked,
    onCheckedChange,
    onChange,
    ...inputProps
  } = rest as typeof rest & {
    label?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    checked?: boolean;
    defaultChecked?: boolean;
  };

  const uid = useId();
  const inputId = id ?? `${uid}switch`;
  const texts = typeof stateText === 'object' ? stateText : undefined;
  const inputRef = useRef<HTMLInputElement | null>(null);
  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node;
      if (typeof ref === 'function') ref(node);
      else if (ref) ref.current = node;
    },
    [ref],
  );

  // React keeps a press made before hydration in the DOM but not in the
  // app's state, so the switch would show a state the app does not hold.
  // Tell the app instead. React syncs a controlled `checked` before effects
  // run, so after hydration the two only differ in that case.
  useEffect(() => {
    const input = inputRef.current;
    if (input && checked !== undefined && input.checked !== checked) onCheckedChange?.(input.checked);
  }, [checked, onCheckedChange]);

  function handleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange?.(event);
    onCheckedChange?.(event.currentTarget.checked);
  }

  // The label goes inside the host, so the host lines it up with the track
  // whatever layout the page puts the host in.
  return createElement(
    'artui-switch',
    {
      'state-text': stateText ? '' : undefined,
      'text-on': texts?.on,
      'text-off': texts?.off,
    },
    label ? (
      <label htmlFor={inputId} className="artui-switch-label">
        {label}
      </label>
    ) : null,
    <input
      ref={setRefs}
      id={inputId}
      {...inputProps}
      type="checkbox"
      role="switch"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-busy={pending || undefined}
      checked={checked}
      defaultChecked={defaultChecked}
      onChange={handleChange}
    />,
  );
});
