<script lang="ts">
/**
 * Vue layer for `<artui-password>`. It renders the label, the password input
 * and the show/hide button, so the field is complete in the server HTML, and
 * turns the element's rules into vue-tsc errors: exactly one of label,
 * aria-label or aria-labelledby, and a password autocomplete value. Other
 * attributes, `class` included, go to the `<input>`.
 *
 *   <Password v-model="password" label="Password" autocomplete="current-password" name="password" />
 */
import type { InputHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

/**
 * The autocomplete values of a password field (WCAG 1.3.5): the password of
 * a sign-in form, a new one, or a one-time code. `webauthn` lets a sign-in
 * field offer passkeys too.
 */
export type PasswordAutocomplete = 'current-password' | 'current-password webauthn' | 'new-password' | 'one-time-code';

type PasswordNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

type PasswordBaseProps = {
  /** Required, so password managers and autofill know what the field holds. */
  autocomplete: PasswordAutocomplete;
  /** Name of the show/hide button. It stays the same; aria-pressed says the state. Defaults to "Show password". */
  toggleLabel?: AccessibleText;
  /** Announced when a mouse press shows the password. Defaults to "Password shown". */
  shownMessage?: AccessibleText;
  /** Announced when a mouse press hides the password. Defaults to "Password hidden". */
  hiddenMessage?: AccessibleText;
  /** Id of the input. Defaults to a generated one. */
  id?: string;
  disabled?: boolean;
  /** The element switches the type; it starts as password. */
  type?: never;
  /** The password. Bind it with v-model, or leave it out and read the form. */
  modelValue?: string;
  /** Bind the value with v-model. */
  value?: never;
};

type InputAttributes = Omit<InputHTMLAttributes, keyof PasswordBaseProps | 'aria-label' | 'aria-labelledby'>;

export type PasswordProps = PasswordBaseProps & PasswordNameProps;
</script>

<script setup lang="ts">
import { computed, useId } from 'vue';

import '../password-element';

defineOptions({ inheritAttrs: false });

// The input attributes stay out of the runtime props, so they reach the
// <input> through $attrs; vue-tsc still checks them.
const props = withDefaults(defineProps<PasswordProps & /* @vue-ignore */ InputAttributes>(), {
  toggleLabel: 'Show password',
});
// NOTE: a prop and an emit, not defineModel or v-model on the input. Both
// bind `value` always, and Vue writes `value` while it hydrates an <input>,
// wiping what the user typed before the app hydrated. Left unbound, the
// field keeps it.
const emit = defineEmits<{ 'update:modelValue': [value: string] }>();

const uid = useId();
const inputId = computed(() => props.id ?? `${uid}-password`);
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
// Left out when no value is bound, so hydration keeps what the user typed.
const valueBinding = computed(() => (props.modelValue === undefined ? {} : { value: props.modelValue }));

function handleInput(event: Event): void {
  emit('update:modelValue', (event.target as HTMLInputElement).value);
}

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const EYE_MARK = { 'data-artui-icon': 'eye' };
const EYE_OFF_MARK = { 'data-artui-icon': 'eye-off' };
// A press before hydration has already switched the type and aria-pressed
// on the server HTML; Vue would warn about the difference.
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<template>
  <component :is="'artui-password'" :shown-message="props.shownMessage" :hidden-message="props.hiddenMessage">
    <label v-if="props.label" :for="inputId" class="artui-password-label">{{ props.label }}</label>
    <input
      v-bind="{ ...$attrs, ...ALLOW_STATE_MISMATCH, ...valueBinding }"
      :id="inputId"
      type="password"
      :autocomplete="props.autocomplete"
      :disabled="props.disabled"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
      @input="handleInput"
    />
    <button
      type="button"
      aria-pressed="false"
      :aria-label="props.toggleLabel"
      :disabled="props.disabled"
      v-bind="ALLOW_STATE_MISMATCH"
    >
      <svg
        v-bind="EYE_MARK"
        aria-hidden="true"
        focusable="false"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2.5 12c2.2-4.2 5.6-6.5 9.5-6.5s7.3 2.3 9.5 6.5c-2.2 4.2-5.6 6.5-9.5 6.5S4.7 16.2 2.5 12z" />
        <circle cx="12" cy="12" r="3.2" />
      </svg>
      <svg
        v-bind="EYE_OFF_MARK"
        aria-hidden="true"
        focusable="false"
        width="20"
        height="20"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <path d="M2.5 10.5c2.2 3.4 5.6 5.3 9.5 5.3s7.3-1.9 9.5-5.3" />
        <path d="M5.4 13.8 3.8 16M9.5 15.5l-.7 2.6M14.5 15.5l.7 2.6M18.6 13.8l1.6 2.2" />
      </svg>
    </button>
  </component>
</template>
