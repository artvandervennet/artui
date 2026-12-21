<script lang="ts">
/**
 * A named cluster of controls in a Toolbar, such as the alignment buttons.
 * vue-tsc requires its name. The arrow keys move through it like through
 * the rest of the toolbar. `class` goes on the group.
 */
import type { ToolbarNameProps } from './toolbar.vue';

export type ToolbarGroupProps<L extends string> = ToolbarNameProps<L> & {
  // The group owns the role.
  role?: never;
};
</script>

<script setup lang="ts" generic="const L extends string">
import { computed } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TOOLBAR_ORIENTATION } from './toolbar.vue';

const props = defineProps<ToolbarGroupProps<L>>();
useRequiredInject(TOOLBAR_ORIENTATION, '[artui] <ToolbarGroup> must be rendered inside <Toolbar>.');

// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name.
const nameAttributes = computed(() => {
  const { ariaLabel, ariaLabelledby } = props as { ariaLabel?: string; ariaLabelledby?: string };
  return { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby };
});
</script>

<template>
  <div role="group" v-bind="nameAttributes"><slot /></div>
</template>
