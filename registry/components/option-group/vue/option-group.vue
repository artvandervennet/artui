<script lang="ts">
/**
 * Vue layer for `<artui-option-group>`: a fieldset of native radios, or
 * checkboxes with `multiple`, with a legend, an optional hint and error
 * message, in a list or as cards. Put OptionGroupOption children in its
 * default slot, and anything else that belongs in the fieldset after them.
 *
 *   <OptionGroup v-model="delivery" legend="Delivery" required>
 *     <OptionGroupOption value="standard" description="3 to 5 working days">Standard</OptionGroupOption>
 *     <OptionGroupOption value="express">Express</OptionGroupOption>
 *   </OptionGroup>
 *
 *   <OptionGroup v-model="toppings" legend="Toppings" multiple :max="2" hint="Choose up to 2.">
 *     <OptionGroupOption value="ham">Ham</OptionGroupOption>
 *   </OptionGroup>
 *
 * The layer renders the whole group, checked inputs included, so the server
 * HTML works and submits before hydration. Without `multiple`, `v-model`
 * holds the chosen value ("" for none); with it, the checked values, which
 * the element holds the boxes to. Without `v-model`, `default-value` sets the
 * first choice. vue-tsc turns the rules into errors: a non-empty `legend` or
 * `aria-labelledby`, never both; props that count boxes only with
 * `multiple`, `required-message` only without; a `hint` with `max`; no
 * `select-all` with `max`. `class` and other attributes go to
 * `<artui-option-group>`.
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type OptionGroupNameProps<L extends string> =
  | { legend: AccessibleText<L>; 'aria-labelledby'?: never }
  | { legend?: never; 'aria-labelledby': string };

/** What Vue checks at runtime; the rules below narrow it for vue-tsc. */
type OptionGroupRuntimeProps = {
  /** Several choices, from checkboxes. Without it, one choice from radios. */
  multiple?: boolean;
  legend?: string;
  'aria-labelledby'?: string;
  /** Ids of more elements that describe the group. */
  'aria-describedby'?: string;
  /** The chosen value ("" for none), or with `multiple` the checked values. Bind it with `v-model`. */
  modelValue?: string | readonly string[];
  /** Uncontrolled first choice. The server HTML already shows it checked. */
  defaultValue?: string | readonly string[];
  /** Form field name every input shares. Without `multiple`, generated when left out. */
  name?: string;
  /** Help text below the legend, read with the group. */
  hint?: string;
  /** An error that applies now, such as one from the server. Shown, tied to the group, and marks it invalid. */
  error?: string;
  /** An option must be chosen before the form submits; with `multiple`, at least one box. */
  required?: boolean;
  /** Without `multiple`: shown when a required group is submitted with nothing chosen. Default "Choose an option." */
  requiredMessage?: string;
  /** With `multiple`: fewest boxes to check before the form submits. */
  min?: number;
  /** With `multiple`: most boxes to check before the form submits. Needs a `hint` that says so. */
  max?: number;
  /** With `multiple`: shown when fewer than min are checked; `{min}` is filled in. Default "Select at least {min}." */
  minMessage?: AccessibleText;
  /** With `multiple`: shown when more than max are checked; `{max}` is filled in. Default "Select no more than {max}." */
  maxMessage?: AccessibleText;
  /** With `multiple`: adds a select-all checkbox, kept checked, unchecked or mixed by the element. */
  selectAll?: boolean;
  /** With `multiple`: name of the select-all checkbox. Default "Select all". */
  selectAllLabel?: AccessibleText;
  /** "cards" draws each option as a bordered card that is clickable as a whole. */
  variant?: 'list' | 'cards';
  /** Lays the options out in a column (default) or a row. The keys stay the same. */
  orientation?: 'vertical' | 'horizontal';
  /** Disables every input through the fieldset. */
  disabled?: boolean;
  /** Use `v-model`: a `value` attribute on the host would check inputs behind the layer's back. */
  value?: never;
};

type OptionGroupSingleRules = {
  modelValue?: string;
  defaultValue?: string;
  min?: never;
  max?: never;
  minMessage?: never;
  maxMessage?: never;
  selectAll?: never;
  selectAllLabel?: never;
};

// A max must be said up front (WCAG 3.3.2), and select-all would tick more
// boxes than max allows.
type OptionGroupLimitRules =
  | { max: number; hint: string; selectAll?: never; selectAllLabel?: never }
  | { max?: never; hint?: string; selectAll?: boolean; selectAllLabel?: AccessibleText };

type OptionGroupMultipleRules = OptionGroupLimitRules & {
  modelValue?: readonly string[];
  defaultValue?: readonly string[];
  requiredMessage?: never;
};

// `multiple` and `requiredMessage` stay outside the conditional type so
// vue-tsc can infer `M` and `R` from them; the multiple rules turn
// `requiredMessage` into never.
type OptionGroupModeRules<M extends boolean, R extends string> = {
  multiple?: M;
  requiredMessage?: AccessibleText<R>;
} & (M extends true ? OptionGroupMultipleRules : OptionGroupSingleRules);

export type OptionGroupValue<M extends boolean> = M extends true ? string[] : string;
export type OptionGroupProps<L extends string, R extends string, M extends boolean> = OptionGroupRuntimeProps &
  OptionGroupNameProps<L> &
  OptionGroupModeRules<M, R>;

export interface OptionGroupContext {
  isMultiple: Readonly<Ref<boolean>>;
  name: Readonly<Ref<string | undefined>>;
  /** The values rendered as checked: the bound value, or the default one. */
  selection: Readonly<Ref<readonly string[]>>;
  isRequired: Readonly<Ref<boolean>>;
  isInvalid: Readonly<Ref<boolean>>;
  /** Without `multiple`: the option the user picked. */
  select: (value: string) => void;
}

export const OPTION_GROUP_CONTEXT: InjectionKey<OptionGroupContext> = Symbol('artui-option-group');
</script>

<script setup lang="ts" generic="const L extends string, const R extends string, M extends boolean = false">
import { computed, onMounted, provide, ref, useId, useTemplateRef } from 'vue';

import '../option-group-element';

import type { OptionGroupChangeDetail } from '../option-group-element';

// The rules are typed for vue-tsc only: the runtime part keeps `multiple`,
// `required`, `selectAll` and `disabled` Boolean, so a bare attribute is true.
const props = defineProps<OptionGroupRuntimeProps & /* @vue-ignore */ (OptionGroupNameProps<L> & OptionGroupModeRules<M, R>)>();
// NOTE: a prop and an emit, not defineModel: without a parent listener
// defineModel keeps a local copy, a second source of truth next to the inputs.
const emit = defineEmits<{ 'update:modelValue': [value: OptionGroupValue<M>] }>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-labelledby']` is always undefined.
const ariaProps = props as { ariaLabelledby?: string; ariaDescribedby?: string };

const uid = useId();
const hintId = `${uid}-hint`;
const errorId = `${uid}-error`;
const validationId = `${uid}-validation`;
// Read once, as React reads defaultValue when its inputs mount.
const initialValue = toValues(props.defaultValue);
const uncontrolled = ref(typeof props.defaultValue === 'string' ? props.defaultValue : '');
const selected = computed(() => (typeof props.modelValue === 'string' ? props.modelValue : uncontrolled.value));
const errorText = computed(() => props.error?.trim() ?? '');
const hasValidationMessage = computed(() =>
  props.multiple ? props.required || props.min !== undefined || props.max !== undefined : props.required,
);
// Without multiple, the host value names the checked radio, and the element
// checks it. With multiple, it is set only for a bound value, as JSON, and
// holds the boxes to it. NOTE: bound with `.attr`: Vue sets a key the element
// has as a property, and the property is the checked values with multiple.
const hostValue = computed(() => {
  if (!props.multiple) return selected.value;
  return props.modelValue === undefined ? undefined : JSON.stringify(props.modelValue);
});
const describedBy = computed(
  () =>
    [props.hint ? hintId : undefined, ariaProps.ariaDescribedby, errorText.value ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined,
);

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with its own options.
// The element writes the host's value and data-invalid, the fieldset's
// aria-describedby, the inputs' aria-invalid and the validation message, and
// a user may act before Vue hydrates; data-allow-mismatch keeps Vue quiet.
const HOST_MARK = { 'data-allow-mismatch': 'attribute' };
const HINT_MARK = { 'data-artui-hint': '' };
const ERROR_MARK = { 'data-artui-error-message': '' };
const VALIDATION_MARK = { 'data-artui-validation-message': '', 'data-allow-mismatch': 'text' };
const SELECT_ALL_MARK = { 'data-artui-select-all': '' };
const ALLOW_ATTRIBUTE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
const invalidMark = computed(() => (errorText.value ? { 'data-invalid': '' } : {}));

const name = computed(() => (props.multiple ? props.name : (props.name ?? `${uid}-option`)));
const fieldset = useTemplateRef<HTMLFieldSetElement>('fieldset');

function select(value: string): void {
  if (props.modelValue === undefined) uncontrolled.value = value;
  emit('update:modelValue', value as OptionGroupValue<M>);
}

provide(OPTION_GROUP_CONTEXT, {
  isMultiple: computed(() => props.multiple === true),
  name,
  selection: computed(() => (props.multiple ? toValues(props.modelValue ?? initialValue) : [selected.value])),
  isRequired: computed(() => !props.multiple && props.required === true),
  isInvalid: computed(() => errorText.value !== ''),
  select,
});

// A radio checked in the server HTML before hydration is a choice Vue never
// heard of: report it, so the bound value matches what the user sees.
onMounted(() => {
  if (props.multiple) return;
  const radios = fieldset.value?.querySelectorAll<HTMLInputElement>('input[type="radio"]') ?? [];
  const checked = [...radios].find((radio) => radio.checked && radio.name === name.value);
  if (checked && checked.value !== selected.value) select(checked.value);
});

// Radios report through OptionGroupOption's change. Unlike React's
// flushSync, Vue renders the parent's answer a microtask later: the element
// holds a bound group of boxes to its old value until then.
function handleChange(event: Event): void {
  if (!props.multiple) return;
  emit('update:modelValue', (event as CustomEvent<OptionGroupChangeDetail>).detail.value as OptionGroupValue<M>);
}

function toValues(value: string | readonly string[] | undefined): readonly string[] {
  if (value === undefined) return [];
  return typeof value === 'string' ? [value] : value;
}
</script>

<template>
  <component
    :is="'artui-option-group'"
    v-bind="{ ...HOST_MARK, ...invalidMark }"
    :multiple="props.multiple ? '' : undefined"
    :value.attr="hostValue"
    :required="props.multiple && props.required ? '' : undefined"
    :min="props.multiple ? props.min : undefined"
    :max="props.multiple ? props.max : undefined"
    :min-message="props.multiple ? props.minMessage : undefined"
    :max-message="props.multiple ? props.maxMessage : undefined"
    :required-message="props.multiple ? undefined : props.requiredMessage"
    :variant="props.variant === 'cards' ? 'cards' : undefined"
    :orientation="props.orientation"
    :error="errorText || undefined"
    @artui-change="handleChange"
  >
    <fieldset
      ref="fieldset"
      :disabled="props.disabled"
      :aria-labelledby="ariaProps.ariaLabelledby"
      :aria-describedby="describedBy"
      v-bind="ALLOW_ATTRIBUTE_MISMATCH"
    >
      <legend v-if="props.legend" class="artui-option-group-legend">{{ props.legend }}</legend>
      <p v-if="props.hint" :id="hintId" class="artui-option-group-hint" v-bind="HINT_MARK">{{ props.hint }}</p>
      <p v-if="errorText" :id="errorId" class="artui-option-group-error" v-bind="ERROR_MARK">{{ errorText }}</p>
      <p v-if="hasValidationMessage" :id="validationId" class="artui-option-group-error" v-bind="VALIDATION_MARK"></p>
      <label v-if="props.multiple && props.selectAll" class="artui-option-group-option" v-bind="SELECT_ALL_MARK">
        <input type="checkbox" />
        <span class="artui-option-group-label">{{ props.selectAllLabel ?? 'Select all' }}</span>
      </label>
      <slot />
    </fieldset>
  </component>
</template>
