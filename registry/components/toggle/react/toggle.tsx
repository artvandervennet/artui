import { createContext, createElement, useId, useRef, useState } from 'react';

import { withClassName } from '../../../lib/class-name';
import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';

import '../toggle-group-element';
import { PRESSED_CHANGE_EVENT } from '../toggle-element';

import type { ButtonHTMLAttributes, ReactElement, ReactNode, Ref } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { PressedChangeDetail } from '../toggle-element';

// Exactly one name source, and it never changes with the state. An icon is
// required where there is no visible text.
type ToggleNameProps =
  | { children: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never; icon?: ReactNode }
  | { 'aria-label': AccessibleText; children?: never; 'aria-labelledby'?: never; icon: ReactNode }
  | { 'aria-labelledby': string; children?: never; 'aria-label'?: never; icon: ReactNode };

// A controlled toggle needs onPressedChange, or a press could never change it.
type ToggleStateProps =
  | { pressed: boolean; onPressedChange: (pressed: boolean) => void; defaultPressed?: never }
  | { pressed?: never; defaultPressed?: boolean; onPressedChange?: (pressed: boolean) => void };

type ToggleOwnProps = {
  /** Shown instead of `icon` while pressed, such as a filled heart. Decorative. */
  pressedIcon?: ReactNode;
  /** A number next to the button, such as the likes. It describes the button; a change the press caused is announced. */
  count?: number | string;
  /** Words read after the count, not shown: "likes" makes "12 likes". */
  countLabel?: AccessibleText;
  /** The app is saving the last press: the button says aria-busy and ignores presses. */
  pending?: boolean;
  /** Announced when pending ends with the state from before the press. Defaults to "Change not saved". */
  rollbackMessage?: AccessibleText;
  /** Class on the button. */
  className?: string;
  /** The `<button>`. */
  ref?: Ref<HTMLButtonElement>;
};

// Attributes the layer and the element own.
type BlockedButtonAttrs =
  | 'type'
  | 'children'
  | 'aria-label'
  | 'aria-labelledby'
  | 'aria-pressed'
  | 'aria-busy'
  | 'value'
  | 'defaultValue';

// JSX skips the excess-property check for hyphenated names, so the owned
// aria attributes are refused by name.
type ToggleButtonAttributes = Omit<ButtonHTMLAttributes<HTMLButtonElement>, keyof ToggleOwnProps | BlockedButtonAttrs> & {
  'aria-pressed'?: never;
  'aria-busy'?: never;
};

export type ToggleProps = ToggleOwnProps & ToggleNameProps & ToggleStateProps & ToggleButtonAttributes;

/**
 * React layer for `<artui-toggle>`: a toggle button. It renders the element,
 * the button with aria-pressed, its icons and the count, so the server HTML
 * is complete, and turns the rules into compile errors: a name from text,
 * aria-label or aria-labelledby, exactly one, an icon where there is no
 * text, and onPressedChange with pressed. Other props go to the `<button>`.
 *
 *   <Toggle pressed={liked} onPressedChange={like} count={12} countLabel="likes" icon={<Heart />}>Like</Toggle>
 *
 * The layer owns the state, so the element never flips it on its own: a
 * press before hydration changes nothing.
 */
export function Toggle(props: ToggleProps): ReactElement {
  const { pressed, defaultPressed = false, onPressedChange, ...rest } = props as ToggleProps & ToggleStateLoose;
  const [innerPressed, setInnerPressed] = useState(defaultPressed);
  const isControlled = pressed !== undefined;

  function handlePress(next: boolean): void {
    if (!isControlled) setInnerPressed(next);
    onPressedChange?.(next);
  }

  return <ToggleView {...(rest as ToggleViewBaseProps)} isPressed={isControlled ? pressed : innerPressed} onPress={handlePress} />;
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

export type ToggleGroupProps = (SingleGroupProps | MultipleGroupProps) &
  GroupNameProps & {
    /** ToggleGroupItem elements, and anything else. */
    children: ReactNode;
    /** Class on the `<artui-toggle-group>`. */
    className?: string;
  };

interface ToggleGroupContextValue {
  isPressed(value: string): boolean;
  press(value: string, pressed: boolean): void;
}

const ToggleGroupContext = createContext<ToggleGroupContextValue | null>(null);

/**
 * React layer for `<artui-toggle-group>`: a named group of toggle buttons,
 * one pressed at most (`type="single"`, value a string or null) or any
 * number (`type="multiple"`, value a list). A name is a compile error to
 * leave out. Each toggle in it is a ToggleGroupItem with a value.
 *
 *   <ToggleGroup type="single" aria-label="Text alignment" value={align} onValueChange={setAlign}>
 *     <ToggleGroupItem value="left">Left</ToggleGroupItem>
 *     <ToggleGroupItem value="center">Center</ToggleGroupItem>
 *   </ToggleGroup>
 */
export function ToggleGroup(props: ToggleGroupProps): ReactElement {
  const { type, value, defaultValue, onValueChange, children, className, ...nameProps } = props as ToggleGroupProps &
    ToggleGroupLoose;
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
    'artui-toggle-group',
    { role: 'group', type, controlled: '', className, ...nameProps },
    <ToggleGroupContext.Provider value={{ isPressed: (item) => current.includes(item), press }}>
      {children}
    </ToggleGroupContext.Provider>,
  );
}

export type ToggleGroupItemProps = ToggleOwnProps &
  ToggleNameProps &
  ToggleButtonAttributes & {
    /** What the group's value holds while this toggle is pressed. */
    value: string;
  };

/** A toggle in a ToggleGroup; the group decides whether it is pressed. */
export function ToggleGroupItem(props: ToggleGroupItemProps): ReactElement {
  const group = useRequiredContext(ToggleGroupContext, 'ToggleGroupItem must be inside a ToggleGroup.');
  const { value, ...rest } = props;
  return (
    <ToggleView
      {...(rest as ToggleViewBaseProps)}
      value={value}
      isPressed={group.isPressed(value)}
      onPress={(pressed) => group.press(value, pressed)}
    />
  );
}

type ToggleStateLoose = { pressed?: boolean; defaultPressed?: boolean; onPressedChange?: (pressed: boolean) => void };

type ToggleGroupLoose = {
  value?: string | string[] | null;
  defaultValue?: string | string[] | null;
  onValueChange?: unknown;
};

type ToggleViewBaseProps = ToggleOwnProps &
  ToggleButtonAttributes & {
    children?: string;
    icon?: ReactNode;
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };

type ToggleViewProps = ToggleViewBaseProps & {
  value?: string;
  isPressed: boolean;
  onPress: (pressed: boolean) => void;
};

function ToggleView(props: ToggleViewProps): ReactElement {
  const {
    isPressed,
    onPress,
    value,
    icon,
    pressedIcon,
    count,
    countLabel,
    pending,
    rollbackMessage,
    className,
    ref,
    children,
    'aria-describedby': describedBy,
    ...buttonProps
  } = props;
  const hostRef = useRef<HTMLElement>(null);
  const countId = `${useId()}count`;
  useElementEvent<CustomEvent<PressedChangeDetail>>(hostRef, PRESSED_CHANGE_EVENT, (event) => onPress(event.detail.pressed));

  const hasCount = count !== undefined;
  const descriptions = [describedBy, hasCount ? countId : undefined].filter(Boolean).join(' ');

  // `controlled`: the layer owns the state, so the element only reports
  // presses. Everything the element writes is rendered here too, so the
  // server HTML already matches what it would make.
  return createElement(
    'artui-toggle',
    {
      ref: hostRef,
      controlled: '',
      pressed: isPressed,
      pending: pending === true,
      'rollback-message': rollbackMessage,
      value,
    },
    <button
      {...buttonProps}
      ref={ref}
      type="button"
      className={withClassName('artui-toggle-button', className)}
      aria-pressed={isPressed}
      aria-busy={pending || undefined}
      aria-describedby={descriptions || undefined}
    >
      {renderIcon(icon, pressedIcon ? 'unpressed' : '')}
      {renderIcon(pressedIcon, 'pressed')}
      {children}
    </button>,
    hasCount ? (
      <span id={countId} className="artui-toggle-count" data-artui-count="">
        {count}
        {countLabel ? ' ' : null}
        {countLabel ? <span className="artui-toggle-count-label">{countLabel}</span> : null}
      </span>
    ) : null,
  );
}

function renderIcon(icon: ReactNode, state: string): ReactNode {
  if (!icon) return null;
  return (
    <span className="artui-toggle-icon" data-artui-icon={state} aria-hidden="true">
      {icon}
    </span>
  );
}

function toList(value: string | string[] | null | undefined): string[] {
  if (Array.isArray(value)) return value;
  return value ? [value] : [];
}
