<script lang="ts">
/**
 * A submenu inside a DropdownMenuContent: one DropdownMenuSubTrigger and
 * the DropdownMenuSubContent it opens, which it ties together with ids.
 */
import type { InjectionKey } from 'vue';

/** What DropdownMenuSub gives its parts: the ids that tie the sub-trigger to its submenu. */
export interface DropdownMenuSubContext {
  triggerId: string;
  menuId: string;
}

export const DROPDOWN_MENU_SUB_CONTEXT: InjectionKey<DropdownMenuSubContext> = Symbol('artui-dropdown-menu-sub');
</script>

<script setup lang="ts">
import { provide, useId } from 'vue';

const uid = useId();
provide(DROPDOWN_MENU_SUB_CONTEXT, { triggerId: `${uid}-sub-trigger`, menuId: `${uid}-sub-menu` });
</script>

<template>
  <slot />
</template>
