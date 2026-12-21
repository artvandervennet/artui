<script lang="ts">
/** A data cell, `<td>`, of a Table. Attributes go to the `<td>`. */
import type { TdHTMLAttributes } from 'vue';

export type TableCellProps = {
  /** Aligns a number on its last digit, as its column header does with numeric. */
  numeric?: boolean;
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

// Cell attributes such as colspan reach the <td> as fallthrough; vue-tsc still checks them.
const props = defineProps<TableCellProps & /* @vue-ignore */ Omit<TdHTMLAttributes, keyof TableCellProps>>();
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-* attributes.
const marks = computed((): Record<string, string> => (props.numeric ? { 'data-numeric': '' } : {}));
</script>

<template>
  <td v-bind="marks"><slot /></td>
</template>
