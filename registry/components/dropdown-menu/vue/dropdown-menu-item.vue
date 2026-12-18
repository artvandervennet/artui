<script lang="ts">
/**
 * One action in a DropdownMenu. `@select` runs on click, Enter and Space,
 * and the menu closes after it.
 */
export type DropdownMenuItemProps = {
  /** A prop, not an emit, so vue-tsc requires the `@select` listener. */
  onSelect: () => void;
  /** Sets aria-disabled="true". The element stops the click, so `@select` does not run. */
  disabled?: boolean;
  type?: never;
};
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { DROPDOWN_MENU_CONTEXT } from './dropdown-menu.vue';

const props = defineProps<DropdownMenuItemProps>();

useRequiredInject(DROPDOWN_MENU_CONTEXT, '[artui] <DropdownMenuItem> must be rendered inside <DropdownMenu>.');
</script>

<template>
  <button
    type="button"
    :aria-disabled="props.disabled ? 'true' : undefined"
    class="artui-dropdown-item"
    @click="props.onSelect()"
  >
    <slot />
  </button>
</template>
