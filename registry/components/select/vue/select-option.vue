<script setup lang="ts">
/**
 * An `<option>`. Inside a Select it renders `selected` from the Select's
 * value, so the server HTML shows the selection. `class` and other
 * attributes go to the `<option>`.
 */
import { computed, inject } from 'vue';

import { SELECT_SELECTION } from './select.vue';

const props = defineProps<{ value: string; disabled?: boolean }>();
defineSlots<{ default?: () => unknown }>();

// React's Option works without a Select around it, so this one does too.
const selection = inject(SELECT_SELECTION, null);
const isSelected = computed(() => selection?.value.includes(props.value));
</script>

<template>
  <option :value="props.value" :disabled="props.disabled" :selected="isSelected">
    <slot />
  </option>
</template>
