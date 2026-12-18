<script lang="ts">
/**
 * The submenu a DropdownMenuSubTrigger opens. Its slot holds the submenu's
 * DropdownMenuItem and DropdownMenuSeparator parts. `class` goes to the popover.
 */
export type DropdownMenuSubContentProps = {
  // Attributes the sub-trigger's wiring depends on.
  id?: never;
  popover?: never;
};
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { DROPDOWN_MENU_SUB_CONTEXT } from './dropdown-menu-sub.vue';

defineProps<DropdownMenuSubContentProps>();

const { triggerId, menuId } = useRequiredInject(
  DROPDOWN_MENU_SUB_CONTEXT,
  '[artui] <DropdownMenuSubContent> must be rendered inside <DropdownMenuSub>.',
);

// The same markup as DropdownMenuContent; see the note there on focusgroup,
// the roles the element adds and hydration.
const POPOVER = { popover: 'auto' };
const MENU_GROUP = { focusgroup: 'menu nomemory' };
</script>

<template>
  <div :id="menuId" v-bind="POPOVER" class="artui-dropdown-content">
    <div v-bind="MENU_GROUP" :aria-labelledby="triggerId"><slot /></div>
  </div>
</template>
