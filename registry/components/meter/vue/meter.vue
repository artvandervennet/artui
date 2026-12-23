<script lang="ts">
/**
 * Vue layer for `<artui-meter>`. It renders the label, the native `<meter>`
 * and the value text, with the aria-valuetext the element would write, so
 * the meter is complete in the server HTML, and turns the element's rules
 * into vue-tsc errors: exactly one of label, aria-label or aria-labelledby,
 * and a value text with low, high or optimum. Other attributes, `class`
 * included, go to the `<meter>`.
 *
 *   <Meter label="Disk used" :value="80" :max="100" :low="70" :high="90" :optimum="20" value-text="Almost full" />
 */
import type { MeterHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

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

type MeterBaseProps = {
  /** The measurement, between min and max. */
  value: number;
  /** Default 0. */
  min?: number;
  /** Default 1. */
  max?: number;
  /** Id of the meter. Defaults to a generated one. */
  id?: string;
  /** Comes from valueText. */
  'aria-valuetext'?: never;
  /** The browser reads it from value. */
  'aria-valuenow'?: never;
  /** The browser reads it from min. */
  'aria-valuemin'?: never;
  /** The browser reads it from max. */
  'aria-valuemax'?: never;
};

type MeterAttributes = Omit<
  MeterHTMLAttributes,
  keyof MeterBaseProps | 'aria-label' | 'aria-labelledby' | 'low' | 'high' | 'optimum'
>;

export type MeterProps = MeterBaseProps & MeterNameProps & MeterRangeProps;
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import { getAriaValueText } from '../meter-element';

defineOptions({ inheritAttrs: false });

// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const VALUE_MARK = { 'data-artui-value': '' };

// The meter attributes stay out of the runtime props, so they reach the
// <meter> through $attrs; vue-tsc still checks them.
const props = defineProps<MeterProps & /* @vue-ignore */ MeterAttributes>();

const uid = useId();
const meterId = computed(() => props.id ?? `${uid}-meter`);
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
const ariaValueText = computed(() => {
  if (props.valueText === undefined) return undefined;
  const min = props.min ?? 0;
  const max = props.max ?? 1;
  const fraction = (Math.min(Math.max(props.value, min), max) - min) / (max - min);
  return getAriaValueText(props.valueText, fraction) ?? undefined;
});
</script>

<template>
  <component :is="'artui-meter'">
    <label v-if="props.label" :for="meterId" class="artui-meter-label">{{ props.label }}</label>
    <meter
      v-bind="$attrs"
      :id="meterId"
      :min="props.min"
      :max="props.max"
      :low="props.low"
      :high="props.high"
      :optimum="props.optimum"
      :value="props.value"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
      :aria-valuetext="ariaValueText"
    />
    <span v-if="props.valueText !== undefined" v-bind="VALUE_MARK" aria-hidden="true">{{ props.valueText }}</span>
  </component>
</template>
