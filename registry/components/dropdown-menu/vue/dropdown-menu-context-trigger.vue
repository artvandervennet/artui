<script lang="ts">
/**
 * Used in place of DropdownMenuTrigger, it makes the DropdownMenu a context
 * menu: a right click in the slot, or the context-menu key while focus is
 * in it, opens the menu at that spot. The slot must hold something that
 * takes focus, or keyboard users cannot open the menu.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

export type DropdownMenuContextTriggerProps = {
  /** The menu's accessible name, such as "File actions". */
  menuLabel: AccessibleText;
};
</script>

<script setup lang="ts">
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { DROPDOWN_MENU_CONTEXT } from './dropdown-menu.vue';

const props = defineProps<DropdownMenuContextTriggerProps>();

const { triggerId, isInBar } = useRequiredInject(
  DROPDOWN_MENU_CONTEXT,
  '[artui] <DropdownMenuContextTrigger> must be rendered inside <DropdownMenu>.',
);
if (isInBar) {
  throw new Error(
    '[artui] <DropdownMenuContextTrigger> cannot be used in <DropdownMenuBar>: a menubar opens its menus from trigger buttons.',
  );
}
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// attributes Vue's DOM types lack, and a consumer's vue-tsc checks this file.
const CONTEXT_AREA = { 'data-artui-context-trigger': '' };
</script>

<!-- The hidden span names the menu through DropdownMenuContent's aria-labelledby. -->
<template>
  <div v-bind="CONTEXT_AREA" class="artui-dropdown-context-trigger">
    <span :id="triggerId" hidden>{{ props.menuLabel }}</span>
    <slot />
  </div>
</template>
