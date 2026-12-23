<script lang="ts">
/**
 * The `<button commandfor command="toggle-popover">` that opens a
 * DropdownMenu: the browser opens the menu on click, even before hydration.
 * The slot is the button's name; for a button without text, pass
 * `aria-label` or `aria-labelledby` instead, never both.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type DropdownMenuTriggerOwnProps = {
  /** Sets the native disabled attribute. */
  disabled?: boolean;
  // Attributes the trigger and the element own.
  id?: never;
  type?: never;
  command?: never;
  commandfor?: never;
  'aria-haspopup'?: never;
  'aria-expanded'?: never;
  'aria-controls'?: never;
  role?: never;
};

type TriggerNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type DropdownMenuTriggerProps = DropdownMenuTriggerOwnProps & TriggerNameProps;
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { DROPDOWN_MENU_CONTEXT } from './dropdown-menu.vue';

// The name props stay out of the runtime props, so they reach the <button>
// as attributes. The owned ones are runtime props, so a value passed anyway
// is dropped instead of overriding the trigger's wiring.
const props = defineProps<DropdownMenuTriggerOwnProps & /* @vue-ignore */ TriggerNameProps>();

const { triggerId, menuId, isOpen, isInBar } = useRequiredInject(
  DROPDOWN_MENU_CONTEXT,
  '[artui] <DropdownMenuTrigger> must be rendered inside <DropdownMenu>.',
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const invokerAttributes = { commandfor: menuId, command: 'toggle-popover' };
</script>

<template>
  <button
    type="button"
    :id="triggerId"
    v-bind="invokerAttributes"
    :role="isInBar ? 'menuitem' : undefined"
    aria-haspopup="menu"
    :aria-expanded="isOpen"
    :aria-controls="menuId"
    :disabled="props.disabled"
    class="artui-dropdown-trigger"
  >
    <slot />
  </button>
</template>
