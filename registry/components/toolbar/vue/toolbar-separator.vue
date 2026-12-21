<script lang="ts">
/**
 * A thin rule between controls or groups in a Toolbar. It runs across the
 * toolbar, so its `aria-orientation` is the other one, and the arrow keys
 * pass over it. `class` goes on the separator.
 */
export type ToolbarSeparatorProps = {
  // The separator owns these.
  role?: never;
  'aria-orientation'?: never;
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TOOLBAR_ORIENTATION } from './toolbar.vue';

defineProps<ToolbarSeparatorProps>();
defineSlots<Record<string, never>>();

const orientation = useRequiredInject(TOOLBAR_ORIENTATION, '[artui] <ToolbarSeparator> must be rendered inside <Toolbar>.');
const separatorOrientation = computed(() => (orientation.value === 'horizontal' ? 'vertical' : 'horizontal'));
</script>

<template>
  <div role="separator" :aria-orientation="separatorOrientation"></div>
</template>
