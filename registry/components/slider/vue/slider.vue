<script lang="ts">
/**
 * Vue layer for `<artui-slider>`. It renders one native range input, or two
 * when `thumbs` is given, so the slider is in the server HTML and works
 * before hydration, and turns the naming rules into vue-tsc errors: a single
 * thumb needs `aria-label` or `aria-labelledby`, never both, and each of two
 * thumbs needs a name in its descriptor.
 *
 *   <Slider v-model="volume" :min="0" :max="100" aria-label="Volume" />
 *   <Slider v-model="price" aria-label="Price range" :thumbs="[{ 'aria-label': 'Minimum price' }, { 'aria-label': 'Maximum price' }]" />
 *
 * `v-model` takes a number, or `[low, high]` for a range; without it,
 * `default-value` sets where the thumbs start. The inputs stay the source of
 * truth: the element holds them to a bound value, and `update:modelValue`
 * reports every change, typed like the bound value. `class` and other
 * attributes go to `<artui-slider>`.
 */
import type { AccessibleNameProps, AccessibleText } from '../../../lib/a11y-types';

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
  /** Use `v-model`: a `value` attribute on the host would hold the thumbs behind the layer's back. */
  value?: never;
};

// A single thumb has no slot: its name has to become the input's aria-label,
// so it comes from the props, which also keeps a missing name a type error.
type SliderThumbNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

type SliderSingleProps = SliderCommonProps &
  SliderThumbNameProps & {
    modelValue?: number;
    defaultValue?: number;
    thumbs?: never;
  };

type SliderRangeProps = SliderCommonProps & {
  thumbs: readonly [SliderThumbDescriptor, SliderThumbDescriptor];
  modelValue?: readonly [number, number];
  defaultValue?: readonly [number, number];
  /** The group's name, set on `<artui-slider>`. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
};

export type SliderProps = SliderSingleProps | SliderRangeProps;

/**
 * Ties the emitted value to the bound one, so `v-model` on a `number` or a
 * `[number, number]` ref passes a consumer's strictTemplates. A payload typed
 * `number | [number, number]` would not fit either ref.
 */
type SliderValueProps<V> = { modelValue?: V; defaultValue?: V };
</script>

<script setup lang="ts" generic="V extends number | readonly [number, number]">
import { computed, ref } from 'vue';

import '../slider-element';
import { getFillProperties, toRangeValue } from '../slider-element';

import type { AccessibleNameFields } from '../../../lib/a11y-types';
import type { SliderChangeDetail } from '../slider-element';

type ThumbSource = AccessibleNameFields & {
  formatValue?: (value: number) => string;
};

const props = withDefaults(defineProps<SliderProps & SliderValueProps<V>>(), {
  min: 0,
  max: 100,
  orientation: 'horizontal',
});

const emit = defineEmits<{ 'update:modelValue': [value: V] }>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const names = props as { ariaLabel?: string; ariaLabelledby?: string };

const thumbs = computed<ThumbSource[]>(() =>
  props.thumbs === undefined
    ? [{ 'aria-label': names.ariaLabel, 'aria-labelledby': names.ariaLabelledby }]
    : [...props.thumbs],
);
const isRange = computed(() => thumbs.value.length === 2);
const controlledValues = computed(() => (props.modelValue === undefined ? undefined : toList(props.modelValue)));
// Only a mirror of the element's value, so the text that `formatValue` (a
// function, which can't be an attribute) produces stays current.
const uncontrolledValues = ref(toList(props.defaultValue ?? (props.thumbs ? [props.min, props.max] : props.min)));
const rawValues = computed(() => controlledValues.value ?? uncontrolledValues.value);
const resolvedStep = computed(() => props.step ?? (props.max - props.min) / 100);
// What the inputs will show, so the formatted text and the fill match them.
// The raw values still go into the markup for the element to report.
const values = computed(() =>
  rawValues.value.map((value) => toRangeValue(value, props.min, props.max, resolvedStep.value)),
);
const fill = computed(() => getFillProperties(values.value, props.min, props.max));
// NOTE: the template binds each input's value with `.attr`, React's
// defaultValue: hydration and later renders never move a thumb the user has
// moved. A bound value reaches the thumbs through the host's `value`.

function formatThumb(value: number, index: number): string | undefined {
  return thumbs.value[index]?.formatValue?.(value) ?? props.formatValue?.(value, index);
}

// Unlike React's flushSync, Vue renders the parent's answer a microtask
// later: the element holds a bound slider to its old value until then.
function handleChange(event: Event): void {
  const next = (event as CustomEvent<SliderChangeDetail>).detail.value;
  if (controlledValues.value === undefined) uncontrolledValues.value = next;
  const [first = 0, second = 0] = next;
  // V is the bound value's type, which the union above ties to the mode.
  emit('update:modelValue', (props.thumbs === undefined ? first : [first, second]) as V);
}

function toList(value: number | readonly number[]): number[] {
  return typeof value === 'number' ? [value] : [...value];
}
</script>

<template>
  <component
    :is="'artui-slider'"
    :value="controlledValues?.join(' ')"
    :orientation="props.orientation"
    :disabled="props.disabled ? '' : undefined"
    :large-step="props.largeStep"
    :show-values="props.showValues ? '' : undefined"
    :min-label="props.showValues ? props.formatValue?.(props.min, 0) : undefined"
    :max-label="props.showValues ? props.formatValue?.(props.max, thumbs.length - 1) : undefined"
    :role="isRange ? 'group' : undefined"
    :aria-label="isRange ? names.ariaLabel : undefined"
    :aria-labelledby="isRange ? names.ariaLabelledby : undefined"
    :style="fill"
    @artui-change="handleChange"
  >
    <input
      v-for="(thumb, index) in thumbs"
      :key="index"
      type="range"
      :min="props.min"
      :max="props.max"
      :step="resolvedStep"
      :disabled="props.disabled"
      :aria-orientation="props.orientation"
      :aria-valuetext="formatThumb(values[index] ?? props.min, index)"
      :aria-label="thumb['aria-label'] ?? thumb.children"
      :aria-labelledby="thumb['aria-labelledby']"
      :value.attr="rawValues[index]"
    />
  </component>
</template>
