<script lang="ts">
/**
 * Vue layer for `<artui-menu>`, following the WAI-ARIA APG Menu Button
 * pattern. Its parts render the trigger, popover and item markup with
 * matching ids, so the menu is in the server HTML and opens before
 * hydration. Keyboard, focus and open state live in the element.
 *
 *   <DropdownMenu v-model:open="open">
 *     <DropdownMenuTrigger>Account</DropdownMenuTrigger>
 *     <DropdownMenuContent>
 *       <DropdownMenuItem @select="goToProfile">Profile</DropdownMenuItem>
 *       <DropdownMenuSeparator />
 *       <DropdownMenuSub>
 *         <DropdownMenuSubTrigger>Preferences</DropdownMenuSubTrigger>
 *         <DropdownMenuSubContent>
 *           <DropdownMenuItem @select="setLight">Light theme</DropdownMenuItem>
 *         </DropdownMenuSubContent>
 *       </DropdownMenuSub>
 *     </DropdownMenuContent>
 *   </DropdownMenu>
 *
 * vue-tsc enforces what it can of the React layer's rules: every
 * DropdownMenuItem needs `@select`, and a trigger takes `aria-label` or
 * `aria-labelledby`, never both. A slot cannot be required, so a trigger
 * with no name, or with text and `aria-label`, is left to the element's
 * development report.
 */
import type { InjectionKey, Ref } from 'vue';

export type DropdownMenuProps = {
  /** Opens or closes the menu. Left out, the element owns the open state. */
  open?: boolean;
};

/** What DropdownMenu gives its parts: the ids that tie the trigger to its menu. */
export interface DropdownMenuContext {
  triggerId: string;
  menuId: string;
  isOpen: Readonly<Ref<boolean>>;
}

export const DROPDOWN_MENU_CONTEXT: InjectionKey<DropdownMenuContext> = Symbol('artui-dropdown-menu');
</script>

<script setup lang="ts">
import { provide, toRef, useId } from 'vue';

import '../dropdown-menu-element';

import type { MenuOpenChangeDetail } from '../dropdown-menu-element';

// `open: undefined` keeps an unbound open undefined instead of false, so the
// host gets no open attribute and the element owns the state.
// NOTE: the template binds the boolean, not React's "true"/"false". To Vue's
// server renderer `open` is a boolean attribute, and it writes "false" as a
// bare `open` that the element reads as open. A false boolean renders
// nothing on the server, and the menu starts closed anyway; the client, and
// hydration, which patches every prop of a custom element, write
// open="true" and open="false", which the element follows when they change.
const props = withDefaults(defineProps<DropdownMenuProps>(), { open: undefined });
const emit = defineEmits<{ 'update:open': [open: boolean] }>();

const uid = useId();
provide(DROPDOWN_MENU_CONTEXT, {
  triggerId: `${uid}-trigger`,
  menuId: `${uid}-menu`,
  isOpen: toRef(() => props.open === true),
});

function handleOpenChange(event: CustomEvent<MenuOpenChangeDetail>): void {
  emit('update:open', event.detail.open);
}
</script>

<template>
  <component :is="'artui-menu'" :open="props.open" @artui-open-change="handleOpenChange">
    <slot />
  </component>
</template>
