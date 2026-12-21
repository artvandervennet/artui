<script lang="ts">
/**
 * Vue layer for `<artui-button>`: a native button, or a toggle button with
 * `v-model:pressed`. It renders the element, the button, its icons and a
 * toggle button's count, so the server HTML is complete, and turns the rules
 * into vue-tsc errors: exactly one of label, aria-label or aria-labelledby,
 * no placeholder such as "icon" or "Click here", and toggle-only props such
 * as count only with `pressed`. Other attributes, `class` and `@click`
 * included, go to the `<button>`.
 *
 *   <Button label="Save" type="submit" :pending="saving" />
 *   <Button v-model:pressed="liked" aria-label="Like" :count="likes" count-label="likes">
 *     <template #icon><HeartIcon /></template>
 *     <template #pressed-icon><HeartSolidIcon /></template>
 *   </Button>
 *
 * The `icon` and `pressed-icon` slots are decorative. `:pressed` without
 * v-model starts a toggle button that keeps its own state. While `pending`,
 * or `disabled` with `focusable-when-disabled`, the element stops every
 * press before `@click`.
 */
import type { ButtonHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';
import type { ButtonText } from '../button-element';

export type ButtonNameProps<T extends string> =
  | { label: ButtonText<T>; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': ButtonText<T>; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

export type ButtonSharedProps = {
  /**
   * The app is busy with the last press: the button keeps focus and its size and ignores presses. A plain button
   * shows a spinner; a toggle button keeps showing its state and says aria-busy.
   */
  pending?: boolean;
  /** Native disabled: the button leaves the tab order. */
  disabled?: boolean;
  /** With disabled: aria-disabled instead, so the button stays in the tab order and can explain itself. */
  focusableWhenDisabled?: boolean;
  // The layer and the element own these.
  'aria-disabled'?: never;
  'aria-pressed'?: never;
  'aria-busy'?: never;
  role?: never;
};

// The toggle-only props are refused one by one: excess-property checks on a
// union let a prop of the other branch through.
export type PlainButtonProps = {
  /** Default "button", so a button in a form never submits by accident. */
  type?: 'button' | 'submit' | 'reset';
  /** Said once when pending begins; without it nothing is said. Set it when the wait is worth telling, such as "Saving draft". */
  pendingLabel?: AccessibleText;
  /** Sent with the form by a submit button. */
  value?: string;
  pressed?: never;
  count?: never;
  countLabel?: never;
  rollbackMessage?: never;
};

export type ToggleButtonProps = {
  /** The state, with v-model:pressed. Without v-model, the first state of a button that keeps its own. */
  pressed: boolean;
  /** A number next to the button, such as the likes. It describes the button; a change the press caused is announced. */
  count?: number | string;
  /** Words read after the count, not shown: "likes" makes "12 likes". */
  countLabel?: AccessibleText;
  /** Announced when pending ends with the state from before the press. Defaults to "Change not saved". */
  rollbackMessage?: AccessibleText;
  /** What a ButtonGroup's value holds while this button is pressed; ButtonGroupItem sets it. */
  value?: string;
  /** A toggle button never submits. */
  type?: never;
  pendingLabel?: never;
};

export type ButtonAttributes = Omit<
  ButtonHTMLAttributes,
  keyof ButtonSharedProps | keyof PlainButtonProps | 'aria-label' | 'aria-labelledby'
>;
</script>

<script setup lang="ts" generic="const T extends string">
import { computed, useAttrs, useId, useModel } from 'vue';

import '../button-element';
import { PRESSED_CHANGE_EVENT } from '../button-element';

import type { PressedChangeDetail } from '../button-element';

defineOptions({ inheritAttrs: false });

// The button attributes stay out of the runtime props, so they reach the
// <button> through $attrs; vue-tsc still checks them. `pressed` defaults to
// undefined, not the false Vue gives an absent boolean: undefined is a
// plain button.
const props = withDefaults(
  defineProps<ButtonSharedProps & ButtonNameProps<T> & (PlainButtonProps | ToggleButtonProps) & /* @vue-ignore */ ButtonAttributes>(),
  { pressed: undefined },
);
defineEmits<{ 'update:pressed': [pressed: boolean] }>();

// useModel, not defineModel: the prop is declared above, in the union that
// keeps the toggle-only props off a plain button. Without v-model it keeps
// its own state, as defineModel does.
const pressed = useModel(props as { pressed?: boolean }, 'pressed');
const isToggle = computed(() => pressed.value !== undefined);

const attrs = useAttrs();
const countId = `${useId()}-count`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
const hasCount = computed(() => isToggle.value && props.count !== undefined);
const describedBy = computed(
  () => [attrs['aria-describedby'], hasCount.value ? countId : undefined].filter(Boolean).join(' ') || undefined,
);

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const COUNT_MARK = { 'data-artui-count': '' };
const PRESSED_ICON_MARK = { 'data-artui-icon': 'pressed' };
const ICON_MARK = { 'data-artui-icon': '' };
const UNPRESSED_ICON_MARK = { 'data-artui-icon': 'unpressed' };

// A toggle button's host is `controlled`: the layer owns the state, so the
// element only reports presses. Everything the element writes is rendered
// in the template too, so the server HTML already matches what it would
// make. `pressed` and `pending` are bare attributes, left out when false,
// so `artui-button[pressed]` matches only a pressed button. On the client
// Vue assigns the properties, and reads '' as true for a boolean one.
function handlePressedChange(event: Event): void {
  pressed.value = (event as CustomEvent<PressedChangeDetail>).detail.pressed;
}
</script>

<template>
  <component
    :is="'artui-button'"
    :controlled="isToggle ? '' : undefined"
    :pressed="pressed ? '' : undefined"
    :pending="props.pending ? '' : undefined"
    :pending-label="props.pendingLabel"
    :rollback-message="props.rollbackMessage"
    :value="isToggle ? props.value : undefined"
    @[PRESSED_CHANGE_EVENT]="handlePressedChange"
  >
    <button
      v-bind="$attrs"
      :type="isToggle ? 'button' : (props.type ?? 'button')"
      :value="isToggle ? undefined : props.value"
      class="artui-button"
      :disabled="props.disabled && !props.focusableWhenDisabled"
      :aria-pressed="pressed"
      :aria-disabled="(props.pending && !isToggle) || (props.disabled && props.focusableWhenDisabled) || undefined"
      :aria-busy="(props.pending && isToggle) || undefined"
      :aria-describedby="describedBy"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
    >
      <span
        v-if="$slots.icon"
        class="artui-button-icon"
        v-bind="$slots['pressed-icon'] ? UNPRESSED_ICON_MARK : ICON_MARK"
        aria-hidden="true"
        ><slot name="icon"
      /></span>
      <span v-if="isToggle && $slots['pressed-icon']" class="artui-button-icon" v-bind="PRESSED_ICON_MARK" aria-hidden="true"
        ><slot name="pressed-icon"
      /></span>
      <template v-if="props.label">{{ props.label }}</template>
    </button>
    <span v-if="hasCount" :id="countId" class="artui-button-count" v-bind="COUNT_MARK"
      >{{ props.count }}{{ props.countLabel ? ' ' : '' }}<span v-if="props.countLabel" class="artui-button-count-label">{{
        props.countLabel
      }}</span></span
    >
  </component>
</template>
