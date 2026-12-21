import { createElement, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';

import { listDisabledDates, parseIsoDate, toIsoDate } from '../datepicker-dates';
import '../datepicker-element';

import type { ReactElement } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { WeekdayName } from '../datepicker-dates';
import type { MonthChangeDetail } from '../datepicker-element';


// Exactly one label source is required; combinations are compile errors.
type DatepickerLabelProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type DatepickerBaseProps = {
  value: Date | null;
  onChange: (next: Date | null) => void;
  /** BCP-47 locale tag. Defaults to navigator.language. */
  locale?: string;
  /** First day of the calendar week. Defaults to the first day of the locale. */
  weekStart?: WeekdayName;
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
  /** External validation error shown above the input and wired via aria-describedby. */
  error?: string;
  required?: boolean;
  /** Form field name the date is submitted under, as `YYYY-MM-DD`. */
  name?: string;
};

export type DatepickerProps = DatepickerBaseProps & DatepickerLabelProps;

/**
 * React layer for `<artui-datepicker>`. It renders the label, the native date
 * input and the error message inside the element, so the field works in the
 * server HTML before any script runs, and keeps the compile errors for a
 * missing or doubled label source. The calendar, keyboard handling and
 * validation live in the element.
 */
export function Datepicker(props: DatepickerProps): ReactElement {
  const {
    value,
    onChange,
    locale,
    weekStart,
    min,
    max,
    isDateDisabled,
    error,
    required,
    name,
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
  } = props as DatepickerBaseProps & {
    label?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
  };

  const id = useId();
  const inputId = `${id}-input`;
  const errorId = `${id}-error`;
  const hostRef = useRef<HTMLElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const isoValue = value ? toIsoDate(value) : '';

  useElementEvent(inputRef, 'change', (event) => {
    onChange(parseIsoDate((event.target as HTMLInputElement).value));
  });

  // The element can't take a function, so the predicate is answered per month:
  // the element asks before drawing one and reads `disabled-dates` right after.
  useElementEvent<CustomEvent<MonthChangeDetail>>(hostRef, 'artui-month-change', (event) => {
    const host = event.currentTarget as HTMLElement;
    if (isDateDisabled) host.setAttribute('disabled-dates', listDisabledDates(event.detail, isDateDisabled));
    else host.removeAttribute('disabled-dates');
  });

  // The value goes on the host, which copies a change onto the input; the
  // input itself stays uncontrolled so its own `change` event carries the pick.
  return createElement(
    'artui-datepicker',
    { ref: hostRef, value: isoValue, locale, 'week-start': weekStart },
    label ? <label htmlFor={inputId}>{label}</label> : null,
    // Before the input, so it is read on the way to the field, not after it.
    <p id={errorId} data-artui-error-message="">
      {error}
    </p>,
    <input
      ref={inputRef}
      id={inputId}
      type="date"
      name={name}
      defaultValue={isoValue}
      min={min ? toIsoDate(min) : undefined}
      max={max ? toIsoDate(max) : undefined}
      required={required}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-describedby={errorId}
      aria-invalid={error?.trim() ? 'true' : 'false'}
    />,
  );
}
