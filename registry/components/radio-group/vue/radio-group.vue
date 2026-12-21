<script lang="ts">
/**
 * Vue layer for `<artui-radio-group>`: a fieldset of native radios with a
 * legend, an optional hint and error message, in a list or as cards. Put
 * RadioGroupOption children in its default slot, and anything else that
 * belongs in the fieldset after them.
 *
 *   <RadioGroup v-model="delivery" legend="Delivery" required>
 *     <RadioGroupOption value="standard" description="3 to 5 working days">Standard</RadioGroupOption>
 *     <RadioGroupOption value="express">Express</RadioGroupOption>
 *   </RadioGroup>
 *
 * The layer renders the whole group, checked radio included, so the server
 * HTML works and submits before hydration. vue-tsc turns the naming rules
 * into errors: a non-empty `legend` or `aria-labelledby`, never both.
 * `v-model` takes the chosen value ("" for none); without it,
 * `default-value` picks the first choice. `class` and other attributes go to
 * `<artui-radio-group>`.
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type RadioGroupNameProps<L extends string> =
  | { legend: AccessibleText<L>; 'aria-labelledby'?: never }
  | { legend?: never; 'aria-labelledby': string };

export type RadioGroupProps<L extends string, M extends string> = RadioGroupNameProps<L> & {
  /** The chosen value, "" for none. Bind it with `v-model`. */
  modelValue?: string;
  /** Uncontrolled first choice. The server HTML already shows it checked. */
  defaultValue?: string;
  /** Form field name every radio shares. Generated when left out. */
  name?: string;
  /** Help text below the legend, read with the group. */
  hint?: string;
  /** Ids of more elements that describe the group. */
  'aria-describedby'?: string;
  /** One option must be chosen before the form submits. */
  required?: boolean;
  /** Shown when a required group is submitted with nothing chosen. Default "Choose an option." */
  requiredMessage?: AccessibleText<M>;
  /** An error that applies now, such as one from the server. Marks the group invalid. */
  error?: string;
  /** "cards" draws each option as a bordered card that is clickable as a whole. */
  variant?: 'list' | 'cards';
  /** Lays the options out in a column (default) or a row. The keys stay the same. */
  orientation?: 'vertical' | 'horizontal';
  disabled?: boolean;
  /** Use `v-model`: a `value` attribute on the host would check radios behind the layer's back. */
  value?: never;
};

export interface RadioGroupContext {
  name: Readonly<Ref<string>>;
  selected: Readonly<Ref<string>>;
  isRequired: Readonly<Ref<boolean>>;
  isInvalid: Readonly<Ref<boolean>>;
  select: (value: string) => void;
}

export const RADIO_GROUP_CONTEXT: InjectionKey<RadioGroupContext> = Symbol('artui-radio-group');
</script>

<script setup lang="ts" generic="const L extends string, const M extends string">
import { computed, onMounted, provide, ref, useId, useTemplateRef } from 'vue';

import { DEFAULT_RADIO_GROUP_REQUIRED_MESSAGE } from '../radio-group-element';
import '../radio-group-element';

// NOTE: a prop and an emit, not defineModel: without a parent listener
// defineModel keeps a local copy, a second source of truth next to the radios.
const props = defineProps<RadioGroupProps<L, M>>();
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-labelledby']` is always undefined.
const ariaProps = props as { ariaLabelledby?: string; ariaDescribedby?: string };

const uid = useId();
const hintId = `${uid}-hint`;
const errorId = `${uid}-error`;
const uncontrolled = ref(props.defaultValue ?? '');
const selected = computed(() => props.modelValue ?? uncontrolled.value);
const errorText = computed(() => props.error?.trim() ?? '');
const describedBy = computed(
  () =>
    [props.hint ? hintId : undefined, ariaProps.ariaDescribedby, errorText.value ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined,
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with its own options.
const ERROR_MARK = { 'data-artui-error-message': '' };
// The element writes the host's value and data-invalid, the fieldset's
// aria-describedby and the radios' aria-invalid, and a user may act before
// Vue hydrates.
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };

const name = computed(() => props.name ?? `${uid}-radio`);
const fieldset = useTemplateRef<HTMLFieldSetElement>('fieldset');

function select(value: string): void {
  if (props.modelValue === undefined) uncontrolled.value = value;
  emit('update:modelValue', value);
}

provide(RADIO_GROUP_CONTEXT, {
  name,
  selected,
  isRequired: computed(() => props.required),
  isInvalid: computed(() => errorText.value !== ''),
  select,
});

// A radio checked in the server HTML before hydration is a choice Vue never
// heard of: report it, so the bound value matches what the user sees.
onMounted(() => {
  const radios = fieldset.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [];
  const checked = [...radios].find((radio) => radio.checked && radio.name === name.value);
  if (checked && checked.value !== selected.value) select(checked.value);
});
</script>

<template>
  <component
    :is="'artui-radio-group'"
    :value="selected"
    :variant="props.variant === 'cards' ? 'cards' : undefined"
    :orientation="props.orientation"
    :error="errorText || undefined"
    :required-message="props.requiredMessage"
    v-bind="ALLOW_STATE_MISMATCH"
  >
    <fieldset
      ref="fieldset"
      v-bind="ALLOW_STATE_MISMATCH"
      :disabled="props.disabled"
      :aria-labelledby="ariaProps.ariaLabelledby"
      :aria-describedby="describedBy"
    >
      <legend v-if="props.legend" class="artui-radio-group-legend">{{ props.legend }}</legend>
      <p v-if="props.hint" :id="hintId" class="artui-radio-group-hint">{{ props.hint }}</p>
      <p v-if="props.required || errorText" :id="errorId" class="artui-radio-group-error" v-bind="ERROR_MARK">
        {{ errorText || props.requiredMessage || DEFAULT_RADIO_GROUP_REQUIRED_MESSAGE }}
      </p>
      <slot />
    </fieldset>
  </component>
</template>
