<script setup lang="ts">
/**
 * An `<optgroup>`. `label` is required: it names the group, in the native
 * select and in the multi-select listbox. `class` and other attributes go
 * to the `<optgroup>`.
 */
const props = defineProps<{ label: string; disabled?: boolean }>();
defineSlots<{ default?: () => unknown }>();
</script>

<template>
  <optgroup :label="props.label" :disabled="props.disabled">
    <slot />
  </optgroup>
</template>
