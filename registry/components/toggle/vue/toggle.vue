<script lang="ts">
/**
 * Vue layer for `<artui-toggle>`: a toggle button. It renders the element,
 * the button with aria-pressed, its icons and the count, so the server HTML
 * is complete, and turns the naming rule into vue-tsc errors: exactly one of
 * label, aria-label or aria-labelledby, and the name never changes with the
 * state. Other attributes, `class` included, go to the `<button>`.
 *
 *   <Toggle v-model:pressed="liked" aria-label="Like" :count="likes" count-label="likes" :pending="saving">
 *     <template #icon><HeartIcon /></template>
 *     <template #pressed-icon><HeartSolidIcon /></template>
 *   </Toggle>
 *
 * The `icon` and `pressed-icon` slots are decorative; the stylesheet shows
 * the one for the state. Without v-model:pressed the toggle keeps its own
 * state. The layer owns the state, so a press before hydration changes nothing.
 */
import type { ButtonHTMLAttributes } from 'vue';

import type { AccessibleText } from '../../../lib/a11y-types';

export type ToggleNameProps =
  | { label: AccessibleText; 'aria-label'?: never; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { label?: never; 'aria-label'?: never; 'aria-labelledby': string };

export type ToggleOwnProps = {
  /** A number next to the button, such as the likes. It describes the button; a change the press caused is announced. */
  count?: number | string;
  /** Words read after the count, not shown: "likes" makes "12 likes". */
  countLabel?: AccessibleText;
  /** The app is saving the last press: the button says aria-busy and ignores presses. */
  pending?: boolean;
  /** Announced when pending ends with the state from before the press. Defaults to "Change not saved". */
  rollbackMessage?: AccessibleText;
  /** What a ToggleGroup's value holds while this toggle is pressed; ToggleGroupItem sets it. */
  value?: string;
  // The layer and the element own these.
  type?: never;
  'aria-pressed'?: never;
  'aria-busy'?: never;
};

export type ToggleButtonAttributes = Omit<ButtonHTMLAttributes, keyof ToggleOwnProps | 'aria-label' | 'aria-labelledby'>;

export type ToggleProps = ToggleOwnProps & ToggleNameProps;
</script>

<script setup lang="ts">
import { computed, useAttrs, useId } from 'vue';

import '../toggle-element';
import { PRESSED_CHANGE_EVENT } from '../toggle-element';

import type { PressedChangeDetail } from '../toggle-element';

defineOptions({ inheritAttrs: false });

// The button attributes stay out of the runtime props, so they reach the
// <button> through $attrs; vue-tsc still checks them.
const props = defineProps<ToggleProps & /* @vue-ignore */ ToggleButtonAttributes>();
const pressed = defineModel<boolean>('pressed', { default: false });

const attrs = useAttrs();
const countId = `${useId()}-count`;
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name, so `props['aria-label']` is always undefined.
const nameProps = props as { ariaLabel?: string; ariaLabelledby?: string };
const describedBy = computed(
  () =>
    [attrs['aria-describedby'], props.count === undefined ? undefined : countId].filter(Boolean).join(' ') ||
    undefined,
);

// NOTE: bound as objects because vue-tsc's strictTemplates rejects data-*
// attributes, and a consumer's vue-tsc checks this file with their options.
const COUNT_MARK = { 'data-artui-count': '' };
const PRESSED_ICON_MARK = { 'data-artui-icon': 'pressed' };
const ICON_MARK = { 'data-artui-icon': '' };
const UNPRESSED_ICON_MARK = { 'data-artui-icon': 'unpressed' };

// The host is `controlled`: the layer owns the state, so the element only
// reports presses. Everything the element writes is rendered in the
// template too, so the server HTML already matches what it would make.
// `pressed` and `pending` are bare attributes, left out when false, so
// `artui-toggle[pressed]` matches only a pressed toggle. On the client Vue
// assigns the properties, and reads '' as true for a boolean one.
function handlePressedChange(event: Event): void {
  pressed.value = (event as CustomEvent<PressedChangeDetail>).detail.pressed;
}
</script>

<template>
  <component
    :is="'artui-toggle'"
    controlled
    :pressed="pressed ? '' : undefined"
    :pending="props.pending ? '' : undefined"
    :rollback-message="props.rollbackMessage"
    :value="props.value"
    @[PRESSED_CHANGE_EVENT]="handlePressedChange"
  >
    <button
      v-bind="$attrs"
      type="button"
      class="artui-toggle-button"
      :aria-pressed="pressed"
      :aria-busy="props.pending || undefined"
      :aria-describedby="describedBy"
      :aria-label="nameProps.ariaLabel"
      :aria-labelledby="nameProps.ariaLabelledby"
    >
      <span
        v-if="$slots.icon"
        class="artui-toggle-icon"
        v-bind="$slots['pressed-icon'] ? UNPRESSED_ICON_MARK : ICON_MARK"
        aria-hidden="true"
        ><slot name="icon"
      /></span>
      <span v-if="$slots['pressed-icon']" class="artui-toggle-icon" v-bind="PRESSED_ICON_MARK" aria-hidden="true"
        ><slot name="pressed-icon"
      /></span>
      <template v-if="props.label">{{ props.label }}</template>
    </button>
    <span v-if="props.count !== undefined" :id="countId" class="artui-toggle-count" v-bind="COUNT_MARK"
      >{{ props.count }}{{ props.countLabel ? ' ' : '' }}<span v-if="props.countLabel" class="artui-toggle-count-label">{{
        props.countLabel
      }}</span></span
    >
  </component>
</template>
