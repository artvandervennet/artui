<script lang="ts">
/**
 * The item that opens a DropdownMenuSub's submenu. The slot is its name;
 * for an item without text, pass `aria-label` or `aria-labelledby`
 * instead, never both.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type DropdownMenuSubTriggerOwnProps = {
  /** Sets aria-disabled="true". The element stops the click and the focus preview, so the submenu does not open. */
  disabled?: boolean;
  // Attributes the sub-trigger and the element own.
  id?: never;
  type?: never;
  command?: never;
  commandfor?: never;
  'aria-haspopup'?: never;
  'aria-expanded'?: never;
  'aria-controls'?: never;
};

type SubTriggerNameProps =
  | { 'aria-label'?: never; 'aria-labelledby'?: never }
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type DropdownMenuSubTriggerProps = DropdownMenuSubTriggerOwnProps & SubTriggerNameProps;
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { DROPDOWN_MENU_SUB_CONTEXT } from './dropdown-menu-sub.vue';

// The name props stay out of the runtime props, so they reach the <button>
// as attributes. The owned ones are runtime props, so a value passed anyway
// is dropped instead of overriding the sub-trigger's wiring.
const props = defineProps<DropdownMenuSubTriggerOwnProps & /* @vue-ignore */ SubTriggerNameProps>();

const { triggerId, menuId } = useRequiredInject(
  DROPDOWN_MENU_SUB_CONTEXT,
  '[artui] <DropdownMenuSubTrigger> must be rendered inside <DropdownMenuSub>.',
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
    aria-haspopup="menu"
    aria-expanded="false"
    :aria-controls="menuId"
    :aria-disabled="props.disabled ? 'true' : undefined"
    class="artui-dropdown-item artui-dropdown-subtrigger"
  >
    <slot />
  </button>
</template>
