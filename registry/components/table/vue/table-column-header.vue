<script lang="ts">
/**
 * A column header, `<th scope="col">`, in the TableHead. Its slot is the
 * column's name and is never empty: wrap it in `<span data-visually-hidden>`
 * to hide it. In a sortable Table it renders its name as a sort button;
 * `:sortable="false"` keeps it plain, and `sortable` makes one column of a
 * plain Table sortable. Attributes go to the `<th>`.
 */
type HeaderOwnProps = {
  /** Aligns the column's numbers on their last digit. Set it on the column's cells too. */
  numeric?: boolean;
  /** Makes this column sortable, or with false keeps it plain in a sortable Table. */
  sortable?: boolean;
  /** The column's key in @sort-change and sort. Default: the header text; pass it when the header is not plain text. */
  column?: string;
  /** The component sets the scope. */
  scope?: never;
  /** Comes from the table's sort. */
  'aria-sort'?: never;
};

export type TableColumnHeaderProps = HeaderOwnProps;
</script>

<script setup lang="ts">
import { computed, Text, useSlots } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TABLE_CONTEXT } from './table.vue';

import type { ThHTMLAttributes, VNode } from 'vue';

import type { SortDirection } from '../table-element';

// Cell attributes such as colspan reach the <th> as fallthrough; vue-tsc still checks them.
// NOTE: sortable is undefined when left out, not false, so a plain header in a sortable Table follows the Table.
const props = withDefaults(defineProps<TableColumnHeaderProps & /* @vue-ignore */ Omit<ThHTMLAttributes, keyof HeaderOwnProps>>(), {
  sortable: undefined,
});
const slots = useSlots();
const table = useRequiredInject(TABLE_CONTEXT, '[artui] <TableColumnHeader> must be rendered inside <Table>.');
const isSortable = computed(() => props.sortable ?? table.isSortable.value);
// NOTE: an object because Vue's types do not list aria-description yet.
const description = computed(() => ({ 'aria-description': table.sortableDescription.value }));

// Read in the render, where calling the slot is allowed: the column's key
// is its text when no column is given.
function getMarks(): Record<string, string> {
  const marks: Record<string, string> = props.numeric ? { 'data-numeric': '' } : {};
  const key = props.column ?? getText(slots.default?.() ?? []);
  if (isSortable.value && key !== undefined) marks['data-column'] = key;
  return marks;
}

function getDirection(): SortDirection | undefined {
  const key = props.column ?? getText(slots.default?.() ?? []);
  const sort = table.sort.value;
  // While the element sorts it sets aria-sort itself, after a press.
  return isSortable.value && sort && sort.column === key ? sort.direction : undefined;
}

function getText(nodes: VNode[]): string | undefined {
  if (nodes.length === 0 || !nodes.every((node) => node.type === Text)) return undefined;
  return nodes.map((node) => String(node.children)).join('').trim();
}
</script>

<template>
  <th scope="col" :aria-sort="getDirection()" v-bind="getMarks()">
    <button v-if="isSortable" type="button" v-bind="description"><slot /></button>
    <slot v-else />
  </th>
</template>
