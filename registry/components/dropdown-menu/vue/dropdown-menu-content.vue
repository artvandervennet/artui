<script lang="ts">
/**
 * The popover a DropdownMenu opens. Its slot holds DropdownMenuItem,
 * DropdownMenuSeparator and DropdownMenuSub parts. `class` goes to the popover.
 */
export type DropdownMenuContentProps = {
  // Attributes the trigger's wiring depends on.
  id?: never;
  popover?: never;
};
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { DROPDOWN_MENU_CONTEXT } from './dropdown-menu.vue';

defineProps<DropdownMenuContentProps>();

const { triggerId, menuId } = useRequiredInject(
  DROPDOWN_MENU_CONTEXT,
  '[artui] <DropdownMenuContent> must be rendered inside <DropdownMenu>.',
);

// The focusgroup sits inside the popover, not on it: Chromium drops the
// focusgroup keys on a popover element. The markup carries no menu roles,
// because explicit roles block what focusgroup infers. Where the browser has
// no focusgroup, the element adds role="menu" here and role="menuitem" and
// tabindex="-1" on the items before Vue hydrates. Vue's hydration compares
// only the attributes the layer renders, so those cause no mismatch.
// NOTE: bound as objects because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack (popover, focusgroup).
const POPOVER = { popover: 'auto' };
const MENU_GROUP = { focusgroup: 'menu nomemory' };
</script>

<template>
  <div :id="menuId" v-bind="POPOVER" class="artui-dropdown-content">
    <div v-bind="MENU_GROUP" :aria-labelledby="triggerId"><slot /></div>
  </div>
</template>
