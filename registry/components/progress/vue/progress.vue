<script lang="ts">
/**
 * Vue layer for `<artui-progress>`. It renders the label, the native
 * `<progress>` and the value text, with the aria-valuetext the element would
 * write, so the bar is complete in the server HTML, and turns the element's
 * rules into vue-tsc errors: exactly one of label, aria-label or
 * aria-labelledby. Other attributes, `class` included, go to the `<progress>`.
 *
 *   <Progress label="Uploading files" :value="done" :max="8" :value-text="`${done} of 8 files`" />
 */
import type { ProgressHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type ProgressNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type ProgressBaseProps = {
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
  /** Id of the progress bar. Defaults to a generated one. */
  id?: string;
  /** Comes from valueText. */
  'aria-valuetext'?: never;
  /** The browser reads it from value. */
  'aria-valuenow'?: never;
  /** The browser reads it as 0. */
  'aria-valuemin'?: never;
  /** The browser reads it from max. */
  'aria-valuemax'?: never;
};

type ProgressAttributes = Omit<ProgressHTMLAttributes, keyof ProgressBaseProps | 'aria-label' | 'aria-labelledby'>;

export type ProgressProps = ProgressBaseProps & ProgressNameProps;
</script>

<script setup lang="ts">
import { computed, onMounted, ref, useId } from 'vue';

import { HYDRATING_ATTRIBUTE, getAriaValueText } from '../progress-element';

defineOptions({ inheritAttrs: false });

// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const VALUE_MARK = { 'data-artui-value': '' };

// The progress attributes stay out of the runtime props, so they reach the
// <progress> through $attrs; vue-tsc still checks them.
const props = defineProps<ProgressProps & /* @vue-ignore */ ProgressAttributes>();

const uid = useId();
const progressId = computed(() => props.id ?? `${uid}-progress`);
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
const isIndeterminate = computed(() => props.value === undefined || props.value === null);
const ariaValueText = computed(() => {
  if (props.valueText === undefined) return undefined;
  const fraction = isIndeterminate.value ? null : Math.min(Math.max((props.value as number) / (props.max ?? 1), 0), 1);
  return getAriaValueText(props.valueText, fraction) ?? undefined;
});

// Until mounted the element leaves the region alone, so Vue finds the
// server HTML as it rendered it.
const isHydrating = ref(true);
onMounted(() => {
  isHydrating.value = false;
});
const hostAttributes = computed(() => ({
  region: props.region,
  'complete-message': props.completeMessage,
  [HYDRATING_ATTRIBUTE]: props.region && isHydrating.value ? '' : undefined,
}));
</script>

<template>
  <component :is="'artui-progress'" v-bind="hostAttributes">
    <label v-if="props.label" :for="progressId" class="artui-progress-label">{{ props.label }}</label>
    <progress
      v-bind="$attrs"
      :id="progressId"
      :max="props.max"
      :value="props.value ?? undefined"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
      :aria-valuetext="ariaValueText"
    />
    <span v-if="props.valueText !== undefined" v-bind="VALUE_MARK" aria-hidden="true">{{ props.valueText }}</span>
  </component>
</template>
