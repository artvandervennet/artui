<script lang="ts">
/**
 * A menubar (`<artui-menubar>`): the DropdownMenus in its slot become one
 * row of menu buttons with a single tab stop, for application menus such as
 * File and Edit. Not for site navigation. It needs `aria-label` or
 * `aria-labelledby`, never both.
 *
 *   <DropdownMenuBar aria-label="Document">
 *     <DropdownMenu>
 *       <DropdownMenuTrigger>File</DropdownMenuTrigger>
 *       <DropdownMenuContent>
 *         <DropdownMenuItem @select="save">Save</DropdownMenuItem>
 *       </DropdownMenuContent>
 *     </DropdownMenu>
 *   </DropdownMenuBar>
 */
import type { AccessibleText } from '../../../lib/a11y-types';

type BarNameProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };

export type DropdownMenuBarProps = {
  // The bar owns its role.
  role?: never;
} & BarNameProps;
</script>

<script setup lang="ts">
import { provide } from 'vue';

import '../menubar-element';

import { DROPDOWN_MENU_BAR_CONTEXT } from './dropdown-menu.vue';

// The name props stay out of the runtime props, so they reach the host as
// attributes.
defineProps<{ role?: never } & /* @vue-ignore */ BarNameProps>();

provide(DROPDOWN_MENU_BAR_CONTEXT, true);
</script>

<template>
  <component :is="'artui-menubar'" role="menubar">
    <slot />
  </component>
</template>
