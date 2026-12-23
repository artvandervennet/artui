<script lang="ts">
/**
 * One line of NavLinks: a link, or with `fold` an action that stands at the
 * end of the row while the links are not folded and is the menu's last line
 * while they are. Pressing a fold action closes the menu. `class` goes on
 * the `<li>`.
 */
export type NavItemProps = {
  fold?: boolean;
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { NAV_CONTEXT } from './nav.vue';

const props = defineProps<NavItemProps>();
useRequiredInject(NAV_CONTEXT, '[artui] <NavItem> must be rendered inside <Nav>.');
// NOTE: bound as an object because vue-tsc's strictTemplates rejects
// data-* attributes, and a consumer's vue-tsc checks this file.
const foldMark = computed((): Record<string, string> => (props.fold ? { 'data-fold': '' } : {}));
</script>

<template>
  <li v-bind="foldMark"><slot /></li>
</template>
