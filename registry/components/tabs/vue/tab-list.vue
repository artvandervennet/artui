<script lang="ts">
/**
 * The tab list of Tabs, holding one Tab per panel. vue-tsc requires its name:
 * `aria-label`, or `aria-labelledby` pointing at a visible heading, never
 * both. `class` goes on the list.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

export type TabListProps =
  | { 'aria-label': AccessibleText; 'aria-labelledby'?: never }
  | { 'aria-label'?: never; 'aria-labelledby': string };
</script>

<script setup lang="ts">
import { computed } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TABS_CONTEXT } from './tabs.vue';

const props = defineProps<TabListProps>();
const { orientation } = useRequiredInject(TABS_CONTEXT, '[artui] <TabList> must be rendered inside <Tabs>.');
// NOTE: Vue stores a declared prop under its camelCase name, while the type
// keeps the attribute name.
const nameAttributes = computed(() => {
  const { ariaLabel, ariaLabelledby } = props as { ariaLabel?: string; ariaLabelledby?: string };
  return { 'aria-label': ariaLabel, 'aria-labelledby': ariaLabelledby };
});
</script>

<template>
  <div role="tablist" :aria-orientation="orientation" v-bind="nameAttributes"><slot /></div>
</template>
