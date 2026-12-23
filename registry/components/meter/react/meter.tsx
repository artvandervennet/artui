import { createElement, forwardRef, useId } from 'react';

import { getAriaValueText } from '../meter-element';

import type { MeterHTMLAttributes } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';

// Exactly one name source is required; combinations are compile errors.
type MeterNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

// With low, high or optimum the browser colours a worse value differently;
// the text says it for people who cannot see the colour (WCAG 1.4.1).
type MeterRangeProps =
  | { low?: never; high?: never; optimum?: never; valueText?: AccessibleText }
  | {
      /** Where the low range ends. */
      low?: number;
      /** Where the high range starts. */
      high?: number;
      /** The best value: says whether low, high or the middle is good. */
      optimum?: number;
      /** The value as people read it, such as "80 of 100 GB, almost full". Required with low, high or optimum. */
      valueText: AccessibleText;
    };

type MeterOwnProps = {
  /** The measurement, between min and max. */
  value: number;
  /** Default 0. */
  min?: number;
  /** Default 1. */
  max?: number;
  /** Comes from valueText. */
  'aria-valuetext'?: never;
  /** The browser reads it from value. */
  'aria-valuenow'?: never;
  /** The browser reads it from min. */
  'aria-valuemin'?: never;
  /** The browser reads it from max. */
  'aria-valuemax'?: never;
};

type OwnedMeterAttributes =
  | 'aria-label'
  | 'aria-labelledby'
  | 'low'
  | 'high'
  | 'optimum'
  | 'children'
  | 'dangerouslySetInnerHTML';

export type MeterProps = MeterOwnProps &
  MeterNameProps &
  MeterRangeProps &
  Omit<MeterHTMLAttributes<HTMLMeterElement>, keyof MeterOwnProps | OwnedMeterAttributes>;

/**
 * React layer for `<artui-meter>`. It renders the label, the native `<meter>`
 * and the value text, with the aria-valuetext the element would write, so
 * the meter is complete in the server HTML. A missing or second name, and
 * low, high or optimum without valueText, are compile errors. Every other
 * prop, `className` and `ref` included, goes to the `<meter>`.
 *
 *   <Meter label="Disk used" value={80} max={100} low={70} high={90} optimum={20} valueText="80 of 100 GB, almost full" />
 */
export const Meter = forwardRef<HTMLMeterElement, MeterProps>(function Meter(props, ref) {
  const { value, min, max, id, ...rest } = props;
  const {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    low,
    high,
    optimum,
    valueText,
    ...meterProps
  } = rest as typeof rest & {
    label?: string;
    'aria-label'?: string;
    'aria-labelledby'?: string;
    low?: number;
    high?: number;
    optimum?: number;
    valueText?: string;
  };

  const uid = useId();
  const meterId = id ?? `${uid}meter`;
  const lowest = min ?? 0;
  const fraction = (Math.min(Math.max(value, lowest), max ?? 1) - lowest) / ((max ?? 1) - lowest);

  return createElement(
    'artui-meter',
    null,
    label ? (
      <label htmlFor={meterId} className="artui-meter-label">
        {label}
      </label>
    ) : null,
    <meter
      ref={ref}
      id={meterId}
      {...meterProps}
      min={min}
      max={max}
      low={low}
      high={high}
      optimum={optimum}
      value={value}
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      aria-valuetext={valueText === undefined ? undefined : (getAriaValueText(valueText, fraction) ?? undefined)}
    />,
    valueText === undefined ? null : (
      <span data-artui-value="" aria-hidden="true">
        {valueText}
      </span>
    ),
  );
});
