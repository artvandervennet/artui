<script lang="ts">
/**
 * Vue layer for `<artui-checkbox-group>`: a fieldset of native checkboxes
 * with a legend, an optional hint, error message and select-all checkbox, in
 * a list or as cards. Put CheckboxGroupOption children in its default slot,
 * and anything else that belongs in the fieldset after them.
 *
 *   <CheckboxGroup v-model="toppings" legend="Toppings" name="toppings" :max="2" hint="Choose up to 2.">
 *     <CheckboxGroupOption value="ham" description="From the farm">Ham</CheckboxGroupOption>
 *     <CheckboxGroupOption value="cheese">Cheese</CheckboxGroupOption>
 *   </CheckboxGroup>
 *
 * The layer renders the whole group, checked boxes included, so the server
 * HTML works and submits before hydration. vue-tsc turns the rules into
 * errors: a non-empty `legend` or `aria-labelledby`, never both; a `hint`
 * with `max`; no `select-all` with `max`. `v-model` holds the checked values;
 * without it, `default-value` sets the first ones. The element holds the
 * boxes to a bound value. `class` and other attributes go to
 * `<artui-checkbox-group>`.
 */
import type { InjectionKey, Ref } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

type CheckboxGroupNameProps<L extends string> =
  | { legend: AccessibleText<L>; 'aria-labelledby'?: never }
  | { legend?: never; 'aria-labelledby': string };

// A max must be said up front (WCAG 3.3.2), and select-all would tick more
// boxes than max allows.
type CheckboxGroupLimitProps =
  | { max: number; hint: string; selectAll?: never; selectAllLabel?: never }
  | { max?: never; hint?: string; selectAll?: boolean; selectAllLabel?: AccessibleText };

/** What Vue checks at runtime; the rules above narrow it for vue-tsc. */
type CheckboxGroupRuntimeProps = {
  legend?: string;
  'aria-labelledby'?: string;
  /** Ids of more elements that describe the group. */
  'aria-describedby'?: string;
  /** The checked values. Bind them with `v-model`. */
  modelValue?: readonly string[];
  /** Uncontrolled first values. The server HTML already shows them checked. */
  defaultValue?: readonly string[];
  /** Form field name every checkbox shares. */
  name?: string;
  /** Help text below the legend, read with the group. */
  hint?: string;
  /** An error that applies now, such as one from the server. Shown and tied to the group. */
  error?: string;
  /** At least one box must be checked before the form submits. */
  required?: boolean;
  /** Fewest boxes to check before the form submits. */
  min?: number;
  /** Most boxes to check before the form submits. Needs a `hint` that says so. */
  max?: number;
  /** Shown when fewer than min are checked; `{min}` is filled in. Default "Select at least {min}." */
  minMessage?: AccessibleText;
  /** Shown when more than max are checked; `{max}` is filled in. Default "Select no more than {max}." */
  maxMessage?: AccessibleText;
  /** Adds a select-all checkbox, kept checked, unchecked or mixed by the element. */
  selectAll?: boolean;
  /** Name of the select-all checkbox. Default "Select all". */
  selectAllLabel?: AccessibleText;
  /** "cards" draws each option as a bordered card that is clickable as a whole. */
  variant?: 'list' | 'cards';
  /** Lays the options out in a column (default) or a row. */
  orientation?: 'vertical' | 'horizontal';
  /** Disables every checkbox through the fieldset. */
  disabled?: boolean;
  /** Use `v-model`: a `value` attribute on the host would check boxes behind the layer's back. */
  value?: never;
};

export type CheckboxGroupProps<L extends string> = CheckboxGroupRuntimeProps &
  CheckboxGroupNameProps<L> &
  CheckboxGroupLimitProps;

export interface CheckboxGroupContext {
  name: Readonly<Ref<string | undefined>>;
  /** The values rendered as checked: the bound value, or the default one. */
  selection: Readonly<Ref<readonly string[]>>;
  isInvalid: Readonly<Ref<boolean>>;
}

export const CHECKBOX_GROUP_CONTEXT: InjectionKey<CheckboxGroupContext> = Symbol('artui-checkbox-group');
</script>

<script setup lang="ts" generic="const L extends string">
import { computed, provide, useId } from 'vue';

import '../checkbox-group-element';

import type { CheckboxGroupChangeDetail } from '../checkbox-group-element';

// The rules are typed for vue-tsc only: the runtime part keeps `required`,
// `selectAll` and `disabled` Boolean, so a bare attribute is true.
const props = withDefaults(
  defineProps<CheckboxGroupRuntimeProps & /* @vue-ignore */ (CheckboxGroupNameProps<L> & CheckboxGroupLimitProps)>(),
  { selectAllLabel: 'Select all' },
);
// NOTE: a prop and an emit, not defineModel: without a parent listener
// defineModel keeps a local copy, a second source of truth next to the boxes.
const emit = defineEmits<{ 'update:modelValue': [value: string[]] }>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-labelledby']` is always undefined.
const ariaProps = props as { ariaLabelledby?: string; ariaDescribedby?: string };

const uid = useId();
const hintId = `${uid}-hint`;
const errorId = `${uid}-error`;
const validationId = `${uid}-validation`;
// Read once, as React reads defaultValue when its inputs mount.
const initialValue = props.defaultValue ?? [];
const errorText = computed(() => props.error?.trim() ?? '');
const hasLimit = computed(() => props.required || props.min !== undefined || props.max !== undefined);
// NOTE: bound with `.attr`: Vue sets a key the element has as a property
// (`value` is one, the list of checked values), while the host attribute is
// what holds the boxes to a bound value.
const controlledValue = computed(() => (props.modelValue === undefined ? undefined : JSON.stringify(props.modelValue)));
const describedBy = computed(
  () =>
    [props.hint ? hintId : undefined, ariaProps.ariaDescribedby, errorText.value ? errorId : undefined]
      .filter(Boolean)
      .join(' ') || undefined,
);

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with its own options.
// The element may write data-invalid, aria-describedby and the validation
// message before Vue hydrates; data-allow-mismatch keeps Vue from warning.
const HOST_MARK = { 'data-allow-mismatch': 'attribute' };
const HINT_MARK = { 'data-artui-hint': '' };
const ERROR_MARK = { 'data-artui-error-message': '' };
const VALIDATION_MARK = { 'data-artui-validation-message': '', 'data-allow-mismatch': 'text' };
const SELECT_ALL_MARK = { 'data-artui-select-all': '' };
const ALLOW_ATTRIBUTE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
const invalidMark = computed(() => (errorText.value ? { 'data-invalid': '' } : {}));

provide(CHECKBOX_GROUP_CONTEXT, {
  name: computed(() => props.name),
  selection: computed(() => props.modelValue ?? initialValue),
  isInvalid: computed(() => errorText.value !== ''),
});

// Unlike React's flushSync, Vue renders the parent's answer a microtask
// later: the element holds a bound group to its old value until then.
function handleChange(event: Event): void {
  emit('update:modelValue', (event as CustomEvent<CheckboxGroupChangeDetail>).detail.value);
}
</script>

<template>
  <component
    :is="'artui-checkbox-group'"
    v-bind="{ ...HOST_MARK, ...invalidMark }"
    :value.attr="controlledValue"
    :required="props.required ? '' : undefined"
    :min="props.min"
    :max="props.max"
    :min-message="props.minMessage"
    :max-message="props.maxMessage"
    :variant="props.variant === 'cards' ? 'cards' : undefined"
    :orientation="props.orientation"
    @artui-change="handleChange"
  >
    <fieldset
      :disabled="props.disabled"
      :aria-labelledby="ariaProps.ariaLabelledby"
      :aria-describedby="describedBy"
      v-bind="ALLOW_ATTRIBUTE_MISMATCH"
    >
      <legend v-if="props.legend" class="artui-checkbox-group-legend">{{ props.legend }}</legend>
      <p v-if="props.hint" :id="hintId" class="artui-checkbox-group-hint" v-bind="HINT_MARK">{{ props.hint }}</p>
      <p v-if="errorText" :id="errorId" class="artui-checkbox-group-error" v-bind="ERROR_MARK">{{ errorText }}</p>
      <p v-if="hasLimit" :id="validationId" class="artui-checkbox-group-error" v-bind="VALIDATION_MARK"></p>
      <label v-if="props.selectAll" class="artui-checkbox-group-option" v-bind="SELECT_ALL_MARK">
        <input type="checkbox" />
        <span class="artui-checkbox-group-label">{{ props.selectAllLabel }}</span>
      </label>
      <slot />
    </fieldset>
  </component>
</template>
