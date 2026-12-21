<script lang="ts">
/**
 * Vue layer for `<artui-datepicker>`. It renders the label, the native date
 * input and the error message inside the element, so the field works in the
 * server HTML before any script runs, and turns the element's naming rule
 * into vue-tsc errors: exactly one of label, aria-label or aria-labelledby.
 * The calendar, keyboard handling and validation live in the element.
 *
 *   <Datepicker v-model="date" label="Appointment date" />
 *
 * `v-model` takes a `Date` or null. A change of the bound date is written to
 * the input; a date the user enters stays until the bound date changes.
 *
 * NOTE: React requires `onChange`; vue-tsc cannot require the listener here.
 * `:model-value` without `@update:model-value` compiles, and the parent never
 * hears about the date the user picks. A required `'onUpdate:modelValue'`
 * prop would reject `v-model` itself: vue-tsc 3.4 checks v-model's listener
 * apart from the props, so it never counts as passing that prop.
 */
import type { AccessibleText } from '../../../lib/a11y-types';
import type { WeekdayName } from '../datepicker-dates';

type DatepickerLabelProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type DatepickerBaseProps = {
  /** The date to show, or null for none. Bind it with v-model. */
  modelValue: Date | null;
  /** BCP-47 locale tag. Defaults to navigator.language. */
  locale?: string;
  /** First day of the calendar week. Defaults to the first day of the locale. */
  weekStart?: WeekdayName;
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
  /** External validation error shown below the input and wired via aria-describedby. */
  error?: string;
  required?: boolean;
  /** Form field name the date is submitted under, as `YYYY-MM-DD`. */
  name?: string;
  /** Use `v-model`: a `value` attribute on the host would set the date behind the layer's back. */
  value?: never;
};

export type DatepickerProps = DatepickerBaseProps & DatepickerLabelProps;
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import { listDisabledDates, parseIsoDate, toIsoDate } from '../datepicker-dates';
import '../datepicker-element';

import type { MonthChangeDetail } from '../datepicker-element';

// NOTE: a prop and an emit, not defineModel: without a parent listener
// defineModel keeps a local copy of the date, a second source of truth next to
// the input.
const props = defineProps<DatepickerProps>();
const emit = defineEmits<{ 'update:modelValue': [value: Date | null] }>();

const uid = useId();
const inputId = `${uid}-input`;
const errorId = `${uid}-error`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const labelProps = props as { ariaLabel?: string; ariaLabelledby?: string };
// An empty string, not undefined: the element only writes a `value` attribute
// that is present, so a cleared date has to stay on the host as "".
// NOTE: the input binds it with `.attr`, the counterpart of React's
// defaultValue: the value attribute shows until the user edits the field. A
// plain `:value` sets the live value on every render and on hydration, wiping
// a date the user entered. A new bound date reaches the live value through the
// host's `value` attribute, which the element copies onto the input.
const isoValue = computed(() => (props.modelValue ? toIsoDate(props.modelValue) : ''));
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
// The error is rendered before the input, so it is read on the way to the
// field, not after it.
const ERROR_MARK = { 'data-artui-error-message': '' };

function handleChange(event: Event): void {
  emit('update:modelValue', parseIsoDate((event.target as HTMLInputElement).value));
}

// The element can't take a function, so the predicate is answered per month:
// the element asks before drawing one and reads `disabled-dates` right after,
// before a render could run, so the attribute is set here and not bound.
function handleMonthChange(event: Event): void {
  const host = event.currentTarget as HTMLElement;
  const { detail } = event as CustomEvent<MonthChangeDetail>;
  if (props.isDateDisabled) host.setAttribute('disabled-dates', listDisabledDates(detail, props.isDateDisabled));
  else host.removeAttribute('disabled-dates');
}
</script>

<template>
  <component
    :is="'artui-datepicker'"
    :value="isoValue"
    :locale="props.locale"
    :week-start="props.weekStart"
    @artui-month-change="handleMonthChange"
  >
    <label v-if="props.label" :for="inputId">{{ props.label }}</label>
    <p :id="errorId" v-bind="ERROR_MARK">{{ props.error }}</p>
    <input
      :id="inputId"
      type="date"
      :name="props.name"
      :value.attr="isoValue"
      :min="props.min ? toIsoDate(props.min) : undefined"
      :max="props.max ? toIsoDate(props.max) : undefined"
      :required="props.required"
      :aria-label="labelProps.ariaLabel"
      :aria-labelledby="labelProps.ariaLabelledby"
      :aria-describedby="errorId"
      :aria-invalid="props.error?.trim() ? 'true' : 'false'"
      @change="handleChange"
    />
  </component>
</template>
