<script lang="ts">
/**
 * Vue layer for `<artui-button>`: a native button. It renders the element
 * and the button, so the server HTML is complete, and turns the naming rule
 * into vue-tsc errors: exactly one of label, aria-label or aria-labelledby,
 * and no placeholder such as "icon" or "Click here". Other attributes,
 * `class` and `@click` included, go to the `<button>`.
 *
 *   <Button label="Save" type="submit" :pending="saving" />
 *   <Button aria-label="Delete list" @click="remove"><template #icon><TrashIcon /></template></Button>
 *
 * The `icon` slot is decorative. While `pending`, or `disabled` with
 * `focusable-when-disabled`, the button says aria-disabled and the element
 * stops every press before `@click`.
 */
import type { ButtonHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { ButtonText } from '../button-element';

export type ButtonNameProps<T extends string> =
  | { label: ButtonText<T>; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': ButtonText<T>; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

export type ButtonOwnProps = {
  /** Default "button", so a button in a form never submits by accident. */
  type?: 'button' | 'submit' | 'reset';
  /** The app is busy with the last press: the button keeps focus and its size, shows a spinner and ignores presses. */
  pending?: boolean;
  /** Said once when pending begins; without it nothing is said. Set it when the wait is worth telling, such as "Saving draft". */
  pendingLabel?: AccessibleText;
  /** Native disabled: the button leaves the tab order. */
  disabled?: boolean;
  /** With disabled: aria-disabled instead, so the button stays in the tab order and can explain itself. */
  focusableWhenDisabled?: boolean;
  // The layer and the element own these.
  'aria-disabled'?: never;
  'aria-pressed'?: never;
  role?: never;
};

export type ButtonAttributes = Omit<ButtonHTMLAttributes, keyof ButtonOwnProps | 'aria-label' | 'aria-labelledby'>;
</script>

<script setup lang="ts" generic="const T extends string">
import '../button-element';

defineOptions({ inheritAttrs: false });

// The button attributes stay out of the runtime props, so they reach the
// <button> through $attrs; vue-tsc still checks them.
const props = defineProps<ButtonOwnProps & ButtonNameProps<T> & /* @vue-ignore */ ButtonAttributes>();

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };

// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const ICON_MARK = { 'data-artui-icon': '' };

// `pending` is a bare attribute, left out when false, so
// `artui-button[pending]` matches only a pending button. On the client Vue
// assigns the property, and reads '' as true for a boolean one.
</script>

<template>
  <component :is="'artui-button'" :pending="props.pending ? '' : undefined" :pending-label="props.pendingLabel">
    <button
      v-bind="$attrs"
      :type="props.type ?? 'button'"
      class="artui-button"
      :disabled="props.disabled && !props.focusableWhenDisabled"
      :aria-disabled="props.pending || (props.disabled && props.focusableWhenDisabled) || undefined"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
    >
      <span v-if="$slots.icon" class="artui-button-icon" v-bind="ICON_MARK" aria-hidden="true"><slot name="icon" /></span>
      <template v-if="props.label">{{ props.label }}</template>
    </button>
  </component>
</template>
