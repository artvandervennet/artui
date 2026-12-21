<script setup lang="ts">
/**
 * The row that stands in for the rows while there are none, such as "No
 * planets match" or "Loading planets…". The element spans its cell across
 * every column and leaves it out of sorting and selection. Attributes go to
 * the `<tr>`.
 */
import type { HTMLAttributes, VNode } from 'vue';

// Attributes reach the <tr> as Vue's fallthrough; vue-tsc still checks them.
defineProps</* @vue-ignore */ HTMLAttributes>();
// What to say when there are no rows.
defineSlots<{ default: () => VNode[] }>();
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-* attributes.
const marks: Record<string, string> = { 'data-empty': '' };
</script>

<template>
  <tr v-bind="marks"><td><slot /></td></tr>
</template>
