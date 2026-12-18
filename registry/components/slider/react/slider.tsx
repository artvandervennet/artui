import { createElement, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { useElementEvent } from '../../../lib/use-element-event';
import '../slider-element';
import { getFillProperties, toRangeValue } from '../slider-element';

import type { ReactElement } from 'react';
import type { AccessibleNameFields, AccessibleNameProps } from '../../../lib/a11y-types';
import type { SliderChangeDetail } from '../slider-element';

export type SliderThumbDescriptor = AccessibleNameProps & {
  formatValue?: (value: number) => string;
};

type SliderCommonProps = {
  min?: number;
  max?: number;
  step?: number;
  largeStep?: number;
  disabled?: boolean;
  orientation?: 'horizontal' | 'vertical';
  formatValue?: (value: number, thumbIndex: number) => string;
  showValues?: boolean;
  className?: string;
};

type SliderSingleProps = SliderCommonProps &
  AccessibleNameProps & {
    value?: number;
    defaultValue?: number;
    onValueChange?: (value: number) => void;
    thumbs?: never;
  };

type SliderRangeProps = SliderCommonProps & {
  thumbs: readonly [SliderThumbDescriptor, SliderThumbDescriptor];
  value?: readonly [number, number];
  defaultValue?: readonly [number, number];
  onValueChange?: (value: readonly [number, number]) => void;
  'aria-label'?: string;
  'aria-labelledby'?: string;
};

export type SliderProps = SliderSingleProps | SliderRangeProps;

type ThumbSource = AccessibleNameFields & {
  formatValue?: (value: number) => string;
};

/**
 * React layer for `<artui-slider>`. It renders one native range input, or two
 * when `thumbs` is given, with today's props, so the slider is in the server
 * HTML and every naming rule is a compile error. A controlled `value` goes on
 * the host as well, where the element holds the inputs to it.
 */
export function Slider(props: SliderProps): ReactElement {
  const {
    min = 0,
    max = 100,
    step,
    largeStep,
    disabled = false,
    orientation = 'horizontal',
    formatValue,
    showValues = false,
    className,
  } = props;
  const ref = useRef<HTMLElement>(null);
  const thumbs = getThumbSources(props);
  const isRange = thumbs.length === 2;
  const controlledValues = props.value === undefined ? undefined : toList(props.value);
  // NOTE: only a mirror of the element's value, so the text that `formatValue`
  // (a function, which can't be an attribute) produces stays current.
  const [uncontrolledValues, setUncontrolledValues] = useState(() =>
    toList(props.defaultValue ?? (isRange ? [min, max] : min)),
  );
  const rawValues = controlledValues ?? uncontrolledValues;
  const resolvedStep = step ?? (max - min) / 100;
  // What the inputs will show, so the formatted text and the fill match them.
  // The raw values still go into the markup for the element to report.
  const values = rawValues.map((value) => toRangeValue(value, min, max, resolvedStep));

  useElementEvent<CustomEvent<SliderChangeDetail>>(ref, 'artui-change', (event) => {
    const next = event.detail.value;
    // Render the parent's answer before the element compares the inputs with
    // the host's `value`, as React does for its own controlled inputs.
    flushSync(() => {
      if (controlledValues === undefined) setUncontrolledValues(next);
      notifyChange(props, next);
    });
  });

  const formatThumb = (value: number, index: number): string | undefined =>
    thumbs[index]?.formatValue?.(value) ?? formatValue?.(value, index);
  const lastIndex = thumbs.length - 1;

  const inputs = thumbs.map((thumb, index) => (
    <input
      key={index}
      type="range"
      min={min}
      max={max}
      step={resolvedStep}
      disabled={disabled}
      aria-orientation={orientation}
      aria-valuetext={formatThumb(values[index] ?? min, index)}
      aria-label={thumb['aria-label'] ?? thumb.children}
      aria-labelledby={thumb['aria-labelledby']}
      defaultValue={rawValues[index]}
    />
  ));

  return createElement(
    'artui-slider',
    {
      ref,
      className,
      value: controlledValues?.join(' '),
      orientation,
      disabled: disabled ? '' : undefined,
      'large-step': largeStep,
      'show-values': showValues ? '' : undefined,
      'min-label': showValues ? formatValue?.(min, 0) : undefined,
      'max-label': showValues ? formatValue?.(max, lastIndex) : undefined,
      role: isRange ? 'group' : undefined,
      'aria-label': isRange ? props['aria-label'] : undefined,
      'aria-labelledby': isRange ? props['aria-labelledby'] : undefined,
      style: getFillProperties(values, min, max),
    },
    inputs,
  );
}

function getThumbSources(props: SliderProps): ThumbSource[] {
  if (props.thumbs !== undefined) return [...props.thumbs] as ThumbSource[];
  return [{ children: props.children, 'aria-label': props['aria-label'], 'aria-labelledby': props['aria-labelledby'] }];
}

function notifyChange(props: SliderProps, values: readonly number[]): void {
  const [first = 0, second = 0] = values;
  if (props.thumbs === undefined) props.onValueChange?.(first);
  else props.onValueChange?.([first, second]);
}

function toList(value: number | readonly number[]): number[] {
  return typeof value === 'number' ? [value] : [...value];
}
