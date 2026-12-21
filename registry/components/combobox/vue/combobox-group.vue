<script setup lang="ts">
/**
 * A group of Combobox options. `label` is required: it names the group for
 * screen readers and shows above its options. `class` and other attributes
 * go to the group.
 */
import type { AccessibleText } from '../../../lib/a11y-types';

const props = defineProps<{ label: AccessibleText }>();
defineSlots<{ default?: () => unknown }>();

// The element hides a group whose options are all filtered out.
const ALLOW_STATE_MISMATCH = { 'data-allow-mismatch': 'attribute' };
</script>

<template>
  <div role="group" :aria-label="props.label" v-bind="ALLOW_STATE_MISMATCH">
    <div aria-hidden="true" class="artui-combobox-group-label">{{ props.label }}</div>
    <slot />
  </div>
</template>
