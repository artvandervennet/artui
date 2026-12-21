import { createContext, createElement, useId, useRef, useState } from 'react';

import { withClassName } from '../../../lib/class-name';
import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import '../button-group-element';
import { PRESSED_CHANGE_EVENT } from '../button-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ButtonText, PressedChangeDetail } from '../button-element';

// Exactly one name source, and on a toggle button it never changes with the
// state. An icon is required where there is no visible text.
type ButtonNameProps<T extends string> =
  | { children: ButtonText<T>; 'aria-label'?: never; 'aria-labelledby'?: never; icon?: ReactNode }
  | { 'aria-label': ButtonText<T>; children?: never; 'aria-labelledby'?: never; icon: ReactNode }
  | { 'aria-labelledby': string; children?: never; 'aria-label'?: never; icon: ReactNode };

type ButtonSharedProps = {
  /**
   * The app is busy with the last press: the button keeps focus and its size and ignores presses. A plain button
   * shows a spinner; a toggle button keeps showing its state and says aria-busy.
   */
  pending?: boolean;
  /** Native disabled: the button leaves the tab order. */
  disabled?: boolean;
  /** With disabled: aria-disabled instead, so the button stays in the tab order and can explain itself. */
  focusableWhenDisabled?: boolean;
  /** Class on the `<button>`. */
  className?: string;
  /** The `<button>`. */
  ref?: Ref<HTMLButtonElement>;
};

// The toggle-only props are refused one by one: excess-property checks on a
// union let a prop of the other branch through.
type PlainButtonProps = {
  /** Default "button", so a button in a form never submits by accident. */
  type?: 'button' | 'submit' | 'reset';
  /** Said once when pending begins; without it nothing is said. Set it when the wait is worth telling, such as "Saving draft". */
  pendingLabel?: AccessibleText;
  pressed?: never;
  defaultPressed?: never;
  onPressedChange?: never;
  pressedIcon?: never;
  count?: never;
  countLabel?: never;
  rollbackMessage?: never;
};

type ToggleOwnProps = {
  /** Shown instead of `icon` while pressed, such as a filled heart. Decorative. */
  pressedIcon?: ReactNode;
  /** A number next to the button, such as the likes. It describes the button; a change the press caused is announced. */
  count?: number | string;
  /** Words read after the count, not shown: "likes" makes "12 likes". */
  countLabel?: AccessibleText;
  /** Announced when pending ends with the state from before the press. Defaults to "Change not saved". */
  rollbackMessage?: AccessibleText;
  /** A toggle button never submits. */
  type?: never;
  pendingLabel?: never;
};

// A controlled toggle button needs onPressedChange, or a press could never
// change it. An uncontrolled one needs defaultPressed or onPressedChange, so
// a plain button never turns into a toggle button by accident.
type ToggleStateProps =
  | { pressed: boolean; onPressedChange: (pressed: boolean) => void; defaultPressed?: never }
  | { pressed?: never; defaultPressed: boolean; onPressedChange?: (pressed: boolean) => void }
  | { pressed?: never; defaultPressed?: boolean; onPressedChange: (pressed: boolean) => void };

// JSX skips the excess-property check for hyphenated names, so the owned
// aria attributes are refused by name.
type ButtonAttributes = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  | keyof ButtonSharedProps
  | keyof PlainButtonProps
  | 'children'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-disabled'
  | 'aria-pressed'
  | 'aria-busy'
  | 'role'
> & {
  'aria-disabled'?: never;
  'aria-pressed'?: never;
  'aria-busy'?: never;
};

export type ButtonProps<T extends string = string> = ButtonSharedProps &
  ButtonNameProps<T> &
  (PlainButtonProps | (ToggleOwnProps & ToggleStateProps)) &
  ButtonAttributes;

/**
 * React layer for `<artui-button>`: a native button, or a toggle button with
 * `pressed` and `onPressedChange` (or `defaultPressed`). It renders the
 * element, the button, its icons and a toggle button's count, so the server
 * HTML is complete, and turns the rules into compile errors: a name from
 * text, aria-label or aria-labelledby, exactly one, an icon where there is
 * no text, no placeholder such as "icon" or "Click here", onPressedChange
 * with pressed, and toggle-only props such as count only with a state.
 * Other props go to the `<button>`.
 *
 *   <Button type="submit" pending={isSaving}>Save</Button>
 *   <Button pressed={liked} onPressedChange={like} count={12} countLabel="likes" aria-label="Like" icon={<Heart />} />
 *
 * The layer owns a toggle button's state, so the element never flips it on
 * its own: a press before hydration changes nothing. While `pending`, or
 * `disabled` with `focusableWhenDisabled`, the element stops every press
 * before onClick.
 */
export function Button<const T extends string>(props: ButtonProps<T>): ReactElement {
  const { pressed, defaultPressed, onPressedChange, ...rest } = props as ButtonProps & ToggleStateLoose;
  const [innerPressed, setInnerPressed] = useState(defaultPressed ?? false);
  const isToggle = pressed !== undefined || defaultPressed !== undefined || onPressedChange !== undefined;
  const isControlled = pressed !== undefined;

  function handlePress(next: boolean): void {
    if (!isControlled) setInnerPressed(next);
    onPressedChange?.(next);
  }

  return (
    <ButtonView
      {...(rest as ButtonViewBaseProps)}
      isPressed={isToggle ? (isControlled ? pressed : innerPressed) : undefined}
      onPress={handlePress}
    />
  );
}

type GroupNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type SingleGroupProps =
  | { type: 'single'; value: string | null; onValueChange: (value: string | null) => void; defaultValue?: never }
  | { type: 'single'; value?: never; defaultValue?: string | null; onValueChange?: (value: string | null) => void };

type MultipleGroupProps =
  | { type: 'multiple'; value: string[]; onValueChange: (value: string[]) => void; defaultValue?: never }
  | { type: 'multiple'; value?: never; defaultValue?: string[]; onValueChange?: (value: string[]) => void };

export type ButtonGroupProps = (SingleGroupProps | MultipleGroupProps) &
  GroupNameProps & {
    /** ButtonGroup.Item elements, and anything else. */
    children: ReactNode;
    /** Class on the `<artui-button-group>`. */
    className?: string;
  };

export type ButtonGroupItemProps<T extends string = string> = ButtonSharedProps &
  ButtonNameProps<T> &
  ToggleOwnProps &
  Omit<ButtonAttributes, 'value'> & {
    /** What the group's value holds while this button is pressed. */
    value: string;
    /** The group decides. */
    pressed?: never;
    defaultPressed?: never;
    onPressedChange?: never;
  };

interface ButtonGroupContextValue {
  isPressed(value: string): boolean;
  press(value: string, pressed: boolean): void;
}

const ButtonGroupContext = createContext<ButtonGroupContextValue | null>(null);

/**
 * React layer for `<artui-button-group>`: a named group of toggle buttons,
 * one pressed at most (`type="single"`, value a string or null) or any
 * number (`type="multiple"`, value a list). A name is a compile error to
 * leave out. Each button in it is a ButtonGroup.Item with a value.
 *
 *   <ButtonGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
 *     <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
 *     <ButtonGroup.Item value="center">Center</ButtonGroup.Item>
 *   </ButtonGroup>
 */
export const ButtonGroup = Object.assign(ButtonGroupRoot, { Item: ButtonGroupItem });

function ButtonGroupRoot(props: ButtonGroupProps): ReactElement {
  const { type, value, defaultValue, onValueChange, children, className, ...nameProps } = props as ButtonGroupProps &
    ButtonGroupLoose;
  const [innerValue, setInnerValue] = useState(() => toList(defaultValue));
  const current = value !== undefined ? toList(value) : innerValue;

  function press(item: string, pressed: boolean): void {
    // A single group keeps its pressed item: pressing it again does nothing.
    if (type === 'single' && !pressed) return;
    const next = type === 'single' ? [item] : pressed ? [...current, item] : current.filter((entry) => entry !== item);
    if (value === undefined) setInnerValue(next);
    if (type === 'single') (onValueChange as ((value: string | null) => void) | undefined)?.(next[0] ?? null);
    else (onValueChange as ((value: string[]) => void) | undefined)?.(next);
  }

  return createElement(
    'artui-button-group',
    { role: 'group', type, controlled: '', className, ...nameProps },
    <ButtonGroupContext.Provider value={{ isPressed: (item) => current.includes(item), press }}>
      {children}
    </ButtonGroupContext.Provider>,
  );
}

/** A toggle button in a ButtonGroup; the group decides whether it is pressed. */
function ButtonGroupItem<const T extends string>(props: ButtonGroupItemProps<T>): ReactElement {
  const group = useRequiredContext(ButtonGroupContext, 'ButtonGroup.Item must be inside a ButtonGroup.');
  const { value, ...rest } = props;
  return (
    <ButtonView
      {...(rest as ButtonViewBaseProps)}
      groupValue={value}
      isPressed={group.isPressed(value)}
      onPress={(pressed) => group.press(value, pressed)}
    />
  );
}

type ToggleStateLoose = { pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (pressed: boolean) => void };

type ButtonGroupLoose = {
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onValueChange?: unknown;
};

type ButtonViewBaseProps = ButtonSharedProps &
  Omit<ToggleOwnProps, 'type' | 'pendingLabel'> &
  ButtonAttributes & {
    type?: 'button' | 'submit' | 'reset';
    pendingLabel?: string;
    children?: string;
    icon?: ReactNode;
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };

type ButtonViewProps = ButtonViewBaseProps & {
  /** undefined on a plain button. */
  isPressed: boolean | undefined;
  onPress: (pressed: boolean) => void;
  /** What a ButtonGroup reports while this button is pressed. */
  groupValue?: string;
};

function ButtonView(props: ButtonViewProps): ReactElement {
  const {
    isPressed,
    onPress,
    groupValue,
    type = 'button',
    pending = false,
    pendingLabel,
    rollbackMessage,
    disabled = false,
    focusableWhenDisabled = false,
    className,
    ref,
    icon,
    pressedIcon,
    count,
    countLabel,
    children,
    'aria-describedby': describedBy,
    ...buttonProps
  } = props;
  const hostRef = useRef<HTMLElement>(null);
  const countId = `${useId()}count`;
  useElementEvent<CustomEvent<PressedChangeDetail>>(hostRef, PRESSED_CHANGE_EVENT, (event) => onPress(event.detail.pressed));

  const isToggle = isPressed !== undefined;
  const isSoftDisabled = disabled && focusableWhenDisabled;
  const hasCount = isToggle && count !== undefined;
  const descriptions = [describedBy, hasCount ? countId : undefined].filter(Boolean).join(' ');

  // A toggle button's host is `controlled`: the layer owns the state, so the
  // element only reports presses. Everything the element writes is rendered
  // here too, so the server HTML already matches what it would make.
  return createElement(
    'artui-button',
    {
      ref: hostRef,
      pending,
      'pending-label': pendingLabel,
      controlled: isToggle ? '' : undefined,
      pressed: isPressed,
      'rollback-message': rollbackMessage,
      value: groupValue,
    },
    <button
      {...buttonProps}
      ref={ref}
      type={isToggle ? 'button' : type}
      className={withClassName('artui-button', className)}
      disabled={disabled && !focusableWhenDisabled}
      aria-pressed={isPressed}
      aria-disabled={(pending && !isToggle) || isSoftDisabled || undefined}
      aria-busy={(pending && isToggle) || undefined}
      aria-describedby={descriptions || undefined}
    >
      {renderIcon(icon, pressedIcon ? 'unpressed' : '')}
      {renderIcon(pressedIcon, 'pressed')}
      {children}
    </button>,
    hasCount ? (
      <span id={countId} className="artui-button-count" data-artui-count="">
        {count}
        {countLabel ? ' ' : null}
        {countLabel ? <span className="artui-button-count-label">{countLabel}</span> : null}
      </span>
    ) : null,
  );
}

function renderIcon(icon: ReactNode, state: string): ReactNode {
  if (!icon) return null;
  return (
    <span className="artui-button-icon" data-artui-icon={state} aria-hidden="true">
      {icon}
    </span>
  );
}

function toList(value: string | string[] | null | undefined): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}
