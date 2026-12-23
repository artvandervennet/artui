import { createElement, forwardRef, useEffect, useId, useState } from 'react';

import { HYDRATING_ATTRIBUTE, getAriaValueText } from '../progress-element';

import type { ProgressHTMLAttributes } from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';

// Exactly one name source is required; combinations are compile errors.
type ProgressNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type ProgressOwnProps = {
  /** How far the task is, from 0 to max. Leave it out, or pass null, while the progress is unknown. */
  value?: number | null;
  /** The value of a finished task. Default 1. */
  max?: number;
  /** The value as people read it, such as "3 of 8 files"; screen readers hear it on the bar. */
  valueText?: AccessibleText;
  /** Id of the part of the page the progress loads: it is aria-busy while the bar runs. */
  region?: string;
  /** Announced when the bar reaches max; {label} is the bar's name. Default "{label}: complete". */
  completeMessage?: AccessibleText;
  /** Comes from valueText. */
  'aria-valuetext'?: never;
  /** The browser reads it from value. */
  'aria-valuenow'?: never;
  /** The browser reads it as 0. */
  'aria-valuemin'?: never;
  /** The browser reads it from max. */
  'aria-valuemax'?: never;
};

type OwnedProgressAttributes = 'aria-label' | 'aria-labelledby' | 'children' | 'dangerouslySetInnerHTML';

export type ProgressProps = ProgressOwnProps &
  ProgressNameProps &
  Omit<ProgressHTMLAttributes<HTMLProgressElement>, keyof ProgressOwnProps | OwnedProgressAttributes>;

/**
 * React layer for `<artui-progress>`. It renders the label, the native
 * `<progress>` and the value text, with the aria-valuetext the element would
 * write, so the bar is complete in the server HTML. Exactly one of label,
 * aria-label or aria-labelledby is a compile error otherwise. Every other
 * prop, `className` and `ref` included, goes to the `<progress>`.
 *
 *   <Progress label="Uploading files" value={done} max={8} valueText={`${done} of 8 files`} />
 */
export const Progress = forwardRef<HTMLProgressElement, ProgressProps>(function Progress(props, ref) {
  const { value, max, valueText, region, completeMessage, id, ...rest } = props;
  const {
    label,
    'aria-label': ariaLabel,
    'aria-labelledby': ariaLabelledBy,
    ...progressProps
  } = rest as typeof rest & { label?: string; 'aria-label'?: string; 'aria-labelledby'?: string };

  const uid = useId();
  const progressId = id ?? `${uid}progress`;
  const isIndeterminate = value === undefined || value === null;
  const [isHydrating, setIsHydrating] = useState(true);
  useEffect(() => setIsHydrating(false), []);
  const fraction = isIndeterminate ? null : Math.min(Math.max(value / (max ?? 1), 0), 1);

  return createElement(
    'artui-progress',
    {
      region,
      'complete-message': completeMessage,
      [HYDRATING_ATTRIBUTE]: region && isHydrating ? '' : undefined,
    },
    label ? (
      <label htmlFor={progressId} className="artui-progress-label">
        {label}
      </label>
    ) : null,
    <progress
      ref={ref}
      id={progressId}
      {...progressProps}
      max={max}
      value={isIndeterminate ? undefined : value}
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
