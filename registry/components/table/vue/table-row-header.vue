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
  /** The component sets the scope. */
  scope?: never;
};
</script>

<script setup lang="ts">
import { computed } from 'vue';

// Cell attributes such as rowspan reach the <th> as fallthrough; vue-tsc still checks them.
const props = defineProps<TableRowHeaderProps & /* @vue-ignore */ Omit<ThHTMLAttributes, keyof TableRowHeaderProps>>();
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-* attributes.
const marks = computed((): Record<string, string> => (props.numeric ? { 'data-numeric': '' } : {}));
</script>

<template>
  <th scope="row" v-bind="marks"><slot /></th>
</template>
