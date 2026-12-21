<script lang="ts">
/**
 * Vue layer for `<artui-field>`. It renders the label, the hint and the error
 * message inside the host, in that order above the control, which goes in
 * the default slot. A label is
 * a vue-tsc requirement. `class` and other attributes go to the host.
 *
 *   <Field label="Email" :error="errors.email" validate>
 *     <input v-model="email" type="email" name="email" autocomplete="email" required>
 *   </Field>
 *
 * The element connects a slotted control it did not render once the field
 * has mounted. The slot also passes `control`, the attributes that make the
 * server HTML complete and that name Password, Datepicker and Select through
 * `aria-labelledby`:
 *
 *   <Field v-slot="{ control }" label="Password">
 *     <Password v-bind="control" v-model="password" autocomplete="current-password" />
 *   </Field>
 */
import type { AccessibleText } from '../../../lib/a11y-types';
import type { ValidityFlag } from '../field-element';

/** What the default slot passes: bind it on the control with v-bind="control". */
export interface FieldControlAttributes {
  id: string;
  'aria-labelledby': string;
  'aria-describedby': string | undefined;
  'aria-invalid': 'true' | 'false';
}

export type FieldProps<L extends string> = {
  /** The visible label, rendered as a `<label>` inside the host. Required, and not "" or a placeholder word. */
  label: AccessibleText<L>;
  /** Help text between the label and the control, listed in its aria-describedby. */
  hint?: string;
  /** An error from the app, such as a server response. Wins over a validation message. */
  error?: string;
  /** Show the control's own validation messages (required, type, pattern…) instead of the browser bubble. */
  validate?: boolean;
  /** Messages per failed check, so they can be translated and say how to fix the problem. */
  messages?: Partial<Record<ValidityFlag, string>>;
  /** Which fields carry a mark: required ones (an asterisk, the default), optional ones, or none. */
  marker?: 'required' | 'optional' | 'none';
  /** The mark after a required field's label. Hidden from screen readers. Defaults to "*". */
  requiredMark?: string;
  /** The text after an optional field's label with marker="optional". Defaults to "(optional)". */
  optionalText?: string;
  /** What screen readers say for the mark before an error. Defaults to "Error:". */
  errorLabel?: string;
  /** Show a count against the control's maxlength. */
  counter?: boolean;
  /** The visible count, with {count}, {max} and {remaining}. Defaults to "{count}/{max}". */
  counterText?: string;
  /** Announced near and at the limit, with the same tokens. Defaults to "{remaining} characters left". */
  counterMessage?: string;
  /** Id of the control. Defaults to a generated one. */
  id?: string;
};
</script>

<script setup lang="ts" generic="const L extends string">
import { computed, onMounted, ref, useId } from 'vue';

import { HYDRATING_ATTRIBUTE, VALIDATION_ATTRIBUTE, VALIDITY_MESSAGE_ATTRIBUTES, getWordingStyle } from '../field-element';

const props = defineProps<FieldProps<L>>();
defineSlots<{ default(props: { control: FieldControlAttributes }): unknown }>();

const uid = useId();
const controlId = computed(() => props.id ?? `${uid}-control`);
const labelId = `${uid}-label`;
const hintId = `${uid}-hint`;
const errorId = `${uid}-error`;
const errorText = computed(() => (props.error?.trim() ? props.error : undefined));

// Until mounted the element leaves a slotted control alone, so Vue finds the
// server HTML as it rendered it.
const isHydrating = ref(true);
onMounted(() => {
  isHydrating.value = false;
});

const control = computed<FieldControlAttributes>(() => ({
  id: controlId.value,
  'aria-labelledby': labelId,
  'aria-describedby': [props.hint ? hintId : null, errorText.value ? errorId : null].filter(Boolean).join(' ') || undefined,
  'aria-invalid': errorText.value ? 'true' : 'false',
}));

const hostAttributes = computed(() => ({
  [VALIDATION_ATTRIBUTE]: props.validate ? '' : undefined,
  error: errorText.value,
  marker: props.marker,
  counter: props.counter ? '' : undefined,
  'counter-text': props.counterText,
  'counter-message': props.counterMessage,
  [HYDRATING_ATTRIBUTE]: isHydrating.value ? '' : undefined,
  // Spread, not bound: Vue renders an empty style="" for an undefined :style.
  ...getStyleBinding(),
  ...Object.fromEntries(
    Object.entries(props.messages ?? {}).map(([flag, message]) => [VALIDITY_MESSAGE_ATTRIBUTES[flag as ValidityFlag], message]),
  ),
}));


function getStyleBinding(): { style?: Record<string, string> } {
  const style = getWordingStyle({ requiredMark: props.requiredMark, optionalText: props.optionalText, errorLabel: props.errorLabel });
  return style ? { style } : {};
}

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const HINT_MARK = { 'data-artui-hint': '' };
const ERROR_MARK = { 'data-artui-error-message': '' };
</script>

<template>
  <component :is="'artui-field'" v-bind="hostAttributes">
    <label :id="labelId" :for="controlId" class="artui-field-label">{{ props.label }}</label>
    <p v-if="props.hint" :id="hintId" class="artui-field-hint" v-bind="HINT_MARK">{{ props.hint }}</p>
    <p :id="errorId" class="artui-field-error" v-bind="ERROR_MARK">{{ errorText }}</p>
    <slot :control="control" />
  </component>
</template>
