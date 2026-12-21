<script lang="ts">
/**
 * A column header, `<th scope="col">`, in the TableHead. Its slot is the
 * column's name and is never empty: wrap it in `<span data-visually-hidden>`
 * to hide it. A `sortable` header renders its name as a sort button and
 * vue-tsc requires the `@sort-change` listener: the app sorts the rows and
 * passes `sort-direction` to the column they are sorted by. Attributes go to
 * the `<th>`.
 */
import type { ThHTMLAttributes } from 'vue';

import type { SortDirection } from '../table-element';

type SortProps =
  | {
      /** Renders the header as a sort button. Listen to @sort-change with it. */
      sortable: true;
      /** The order the rows are in, by this column; leave it out while another column sorts them. */
      sortDirection?: SortDirection;
      /** A prop, not an emit, so vue-tsc requires the `@sort-change` listener on a sortable column. */
      onSortChange: (direction: SortDirection) => void;
    }
  | { sortable?: false; sortDirection?: never; onSortChange?: never };

type HeaderOwnProps = {
  /** Aligns the column's numbers on their last digit. Set it on the column's cells too. */
  numeric?: boolean;
  /** The component sets the scope. */
  scope?: never;
  /** Comes from sort-direction. */
  'aria-sort'?: never;
};

export type TableColumnHeaderProps = HeaderOwnProps & SortProps;
</script>

<script setup lang="ts">
import { computed } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TABLE_CONTEXT } from './table.vue';

import type { TableSortChangeDetail } from '../table-element';

// Cell attributes such as colspan reach the <th> as fallthrough; vue-tsc still checks them.
const props = defineProps<TableColumnHeaderProps & /* @vue-ignore */ Omit<ThHTMLAttributes, keyof HeaderOwnProps | 'onSortChange'>>();
const { sortableDescription } = useRequiredInject(
  TABLE_CONTEXT,
  '[artui] <TableColumnHeader> must be rendered inside <Table>.',
);
// NOTE: bound as an object because vue-tsc's strictTemplates rejects data-* attributes.
const marks = computed((): Record<string, string> => (props.numeric ? { 'data-numeric': '' } : {}));
// NOTE: an object for the same reason: Vue's types do not list aria-description yet.
const description = computed(() => ({ 'aria-description': sortableDescription.value }));

function handleSortChange(event: Event): void {
  props.onSortChange?.((event as CustomEvent<TableSortChangeDetail>).detail.direction);
}
</script>

<template>
  <th scope="col" :aria-sort="props.sortDirection" v-bind="marks" @artui-sort-change="handleSortChange">
    <button v-if="props.sortable" type="button" v-bind="description"><slot /></button>
    <slot v-else />
  </th>
</template>
