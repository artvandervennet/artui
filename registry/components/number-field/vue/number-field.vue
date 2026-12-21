<script lang="ts">
/**
 * Vue layer for `<artui-number-field>`. It renders the input, unit and step
 * buttons inside the element, so the server HTML is an input that submits
 * without script. It goes in a Field, which renders the label, hint and
 * error message, with the Field slot's `control` bound on it. It turns the
 * element's rules into vue-tsc errors where literals allow: a missing
 * aria-labelledby (so a NumberField outside a Field), a label, hint or
 * error of its own, `min` above `max`, a `step` of 0 or less, a starting
 * value outside min and max. The element checks the rest. `class` goes to
 * the host; other attributes go to the `<input>`.
 *
 *   <Field v-slot="{ control }" label="Quantity" hint="Up to 10 per order.">
 *     <NumberField v-bind="control" v-model="quantity" name="quantity" :min="1" :max="10" step-buttons />
 *   </Field>
 */
import type { InputHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { NumberFieldValidity } from '../number-field-element';

/** Step buttons with the default names ("Decrease" and "Increase", then the label), or your own words. */
export type NumberFieldStepButtons = boolean | { decrease: AccessibleText; increase: AccessibleText };

// It sits in a Field, whose slot passes the label's id: the Field holds the
// label, hint and error, so they are vue-tsc errors here.
type NumberFieldNameProps = {
  /** The Field label's id. Bind the Field slot's `control` on the NumberField. */
  'aria-labelledby': string;
  'aria-label'?: never;
  /** Pass it to the Field. */
  label?: never;
  /** Pass it to the Field. */
  hint?: never;
  /** Pass it to the Field. */
  error?: never;
};

type NumberFieldBaseProps = {
  /** Shown after the number and read with it: "kg", "€", "%". */
  unit?: string;
  /** BCP-47 tag the number is read and written in. Defaults to the browser's language. */
  locale?: string;
  /** Adds a decrease and an increase button. They stay out of the tab order: the arrow keys do the same. */
  stepButtons?: NumberFieldStepButtons;
  /** The field's own messages, translated. {min}, {max}, {step}, {lower}, {upper} and {example} are filled in. */
  messages?: Partial<Record<NumberFieldValidity, string>>;
  /** Id of the input. Defaults to a generated one. */
  id?: string;
  disabled?: boolean;
  readonly?: boolean;
  'aria-describedby'?: string;
  /** The element makes the text input a spinbutton. */
  type?: never;
  role?: never;
  inputmode?: never;
  /** Bind the number with v-model, or set defaultValue. */
  value?: never;
  'aria-valuenow'?: never;
  'aria-valuemin'?: never;
  'aria-valuemax'?: never;
  'aria-valuetext'?: never;
  /**
   * Off by default: a history list would open on ArrowDown, the key that
   * steps the number.
   * NOTE: a prop of its own, narrowed: Vue's union of autofill tokens,
   * crossed with the name union, is more than vue-tsc can represent (TS2590).
   */
  autocomplete?: 'on' | 'off' | 'transaction-amount';
};

type InputAttributes = Omit<InputHTMLAttributes, keyof NumberFieldBaseProps | 'aria-label' | 'aria-labelledby' | 'min' | 'max' | 'step'>;
</script>

<script
  setup
  lang="ts"
  generic="const Min extends number, const Max extends number, const Step extends number, const Value extends number"
>
import { computed, onMounted, useAttrs, useId, useTemplateRef } from 'vue';

import { getInputMode } from '../number-field-format';
import {
  DEFAULT_DECREASE_LABEL,
  DEFAULT_INCREASE_LABEL,
  NUMBER_FIELD_MESSAGE_ATTRIBUTES,
} from '../number-field-element';

import type { NumberFieldChangeDetail } from '../number-field-element';
import type { NumberFieldScale, NumberFieldValue } from '../number-field-types';

defineOptions({ inheritAttrs: false });

// The input attributes stay out of the runtime props, so they reach the
// <input> through $attrs; vue-tsc still checks them.
// NOTE: Vue turns a missing boolean prop into false; the undefined defaults
// keep a field without v-model uncontrolled and the buttons off.
const props = withDefaults(
  defineProps<
    NumberFieldBaseProps &
      NumberFieldNameProps &
      NumberFieldScale<Min, Max, Step> & {
        /** The number, or null for an empty field. Bind it with v-model. */
        modelValue?: NumberFieldValue<Min, Max, Value> | null;
        /** The number the field starts with, when v-model is not bound. */
        defaultValue?: NumberFieldValue<Min, Max, Value> | null;
      } & /* @vue-ignore */ InputAttributes
  >(),
  { modelValue: undefined, stepButtons: undefined, disabled: undefined, readonly: undefined },
);
// NOTE: a prop and an emit, not defineModel or v-model on the input. The
// number lives on the host, whose `value` property writes a change to the
// input; the input's own value stays unbound, so hydration keeps what the
// user typed before the app ran.
const emit = defineEmits<{ 'update:modelValue': [value: number | null] }>();

const attrs = useAttrs();
const uid = useId();
const inputId = computed(() => props.id ?? `${uid}-input`);
const unitId = `${uid}-unit`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-labelledby']` is always undefined.
const nameProps = props as { ariaLabelledby?: string; ariaDescribedby?: string };
const scale = props as { min?: number; max?: number; step?: number; largeStep?: number };
// The input keeps the number it started with as its default, so a form
// reset goes back to it; later numbers reach it through the host.
const initialValue = (props.modelValue ?? props.defaultValue ?? null) as number | null;
const inputAttrs = computed(() => {
  const { class: _class, ...rest } = attrs;
  return rest;
});

const hostAttributes = computed(() => {
  const attributes: Record<string, unknown> = {
    class: attrs.class,
    min: scale.min,
    max: scale.max,
    step: scale.step,
    'large-step': scale.largeStep,
    locale: props.locale,
  };
  for (const [flag, attribute] of Object.entries(NUMBER_FIELD_MESSAGE_ATTRIBUTES)) {
    attributes[attribute] = props.messages?.[flag as NumberFieldValidity];
  }
  // An attribute, not the host's `value` property: Vue writes 0 to a number
  // property it clears. Left out without v-model, so the field keeps its own.
  if (props.modelValue !== undefined) attributes['^value'] = props.modelValue ?? '';
  return attributes;
});

const buttonWords = computed(() => {
  if (props.stepButtons === true) return { decrease: DEFAULT_DECREASE_LABEL, increase: DEFAULT_INCREASE_LABEL };
  return props.stepButtons || null;
});

// "Decrease Quantity": the button's own word, then the field's name, so two
// number fields on one page never have buttons with the same name.
function getButtonName(kind: 'decrement' | 'increment', word: string): Record<string, string> {
  return { 'aria-label': word, 'aria-labelledby': `${uid}-${kind} ${nameProps.ariaLabelledby}` };
}

// The unit first, where the element adds it, so the Field's hint and error
// ids stay in the order the Field writes them.
const describedBy = computed(
  () => [props.unit && initialValue === null ? unitId : null, nameProps.ariaDescribedby].filter(Boolean).join(' ') || undefined,
);

const host = useTemplateRef<HTMLElement & { value: number | null }>('host');

// Text typed before the app hydrates stays in the field; tell the parent, so
// the model holds the number on screen.
onMounted(() => {
  const element = host.value;
  if (element && props.modelValue !== undefined && element.value !== props.modelValue) {
    emit('update:modelValue', element.value);
  }
});

function handleChange(event: Event): void {
  emit('update:modelValue', (event as CustomEvent<NumberFieldChangeDetail>).detail.value);
}

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const UNIT_MARK = { 'data-artui-unit': '' };
const DECREMENT_MARK = { 'data-artui-decrement': '' };
const INCREMENT_MARK = { 'data-artui-increment': '' };
// The element writes the number in the locale, the spinbutton attributes and
// the disabled state of the buttons, which can happen before hydration.
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<template>
  <component :is="'artui-number-field'" ref="host" v-bind="hostAttributes" @artui-change="handleChange">
    <button
      v-if="buttonWords"
      :id="`${uid}-decrement`"
      type="button"
      tabindex="-1"
      :aria-controls="inputId"
      :disabled="props.disabled"
      v-bind="{ ...DECREMENT_MARK, ...ALLOW_STATE_MISMATCH, ...getButtonName('decrement', buttonWords.decrease) }"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d="M3 8h10" />
      </svg>
    </button>
    <input
      v-bind="{ ...inputAttrs, ...ALLOW_STATE_MISMATCH }"
      :id="inputId"
      type="text"
      :inputmode="getInputMode(scale.min, scale.step ?? 1)"
      :autocomplete="props.autocomplete ?? 'off'"
      :value.attr="initialValue === null ? '' : String(initialValue)"
      :disabled="props.disabled"
      :readonly="props.readonly"
      :aria-labelledby="nameProps.ariaLabelledby"
      :aria-describedby="describedBy"
    />
    <span v-if="props.unit" :id="unitId" aria-hidden="true" v-bind="UNIT_MARK">{{ props.unit }}</span>
    <button
      v-if="buttonWords"
      :id="`${uid}-increment`"
      type="button"
      tabindex="-1"
      :aria-controls="inputId"
      :disabled="props.disabled"
      v-bind="{ ...INCREMENT_MARK, ...ALLOW_STATE_MISMATCH, ...getButtonName('increment', buttonWords.increase) }"
    >
      <svg
        aria-hidden="true"
        focusable="false"
        width="16"
        height="16"
        viewBox="0 0 16 16"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
      >
        <path d="M3 8h10M8 3v10" />
      </svg>
    </button>
  </component>
</template>
