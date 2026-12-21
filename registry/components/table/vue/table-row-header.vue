<script lang="ts">
/**
 * The header cell that starts a body row, `<th scope="row">`, naming the
 * row. Its slot is never empty: wrap the text in
 * `<span data-visually-hidden>` to hide it. Attributes go to the `<th>`.
 */
import type { ThHTMLAttributes } from 'vue';

export type TableRowHeaderProps = {
  /** Aligns a number on its last digit. */
  numeric?: boolean;
  /** The value the table sorts by when the text is formatted. */
  sortValue?: string | number;
  /** The component sets the scope. */
  scope?: never;
  /** The component sets the id: the row's checkbox is named by it. */
  id?: never;
};
</script>

<script setup lang="ts">
import { computed, inject } from 'vue';

import { ROW_CONTEXT } from './table.vue';

// Cell attributes such as rowspan reach the <th> as fallthrough; vue-tsc still checks them.
const props = defineProps<TableRowHeaderProps & /* @vue-ignore */ Omit<ThHTMLAttributes, keyof TableRowHeaderProps>>();
const rowHeaderId = inject(ROW_CONTEXT, undefined);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-* attributes.
const marks = computed((): Record<string, string> => ({
  ...(props.numeric ? { 'data-numeric': '' } : {}),
  ...(props.sortValue === undefined ? {} : { 'data-sort-value': String(props.sortValue) }),
}));
</script>

<template>
  <th :id="rowHeaderId" scope="row" v-bind="marks"><slot /></th>
</template>
