<script lang="ts">
/**
 * The cell with a row's checkbox, first in the row. Its value is the row's
 * key, and it is named "Select" and the row header, as in "Select Mars", so
 * the row needs a TableRowHeader. Attributes go to the `<td>`.
 */
export type TableSelectCellProps = {
  /** The row's key: the value of its checkbox and what selected-rows holds. */
  rowKey: string | number;
};
</script>

<script setup lang="ts">
import { inject, useId } from 'vue';

import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { ROW_CONTEXT, TABLE_CONTEXT } from './table.vue';

import type { TdHTMLAttributes } from 'vue';

// Attributes reach the <td> as fallthrough; vue-tsc still checks them.
const props = defineProps<TableSelectCellProps & /* @vue-ignore */ TdHTMLAttributes>();
defineSlots<Record<string, never>>();
const { selectedRows, selectRowLabel } = useRequiredInject(TABLE_CONTEXT, '[artui] <TableSelectCell> must be rendered inside <Table>.');
const rowHeaderId = inject(ROW_CONTEXT, undefined);
const id = `${useId()}-select`;
const value = String(props.rowKey);
// Read once: after the first render the element checks the boxes, so a
// press on select-all and the app's selected-rows both reach them.
const isInitiallyChecked = selectedRows.value?.includes(value) ?? false;
</script>

<template>
  <td>
    <label>
      <input
        :id="id"
        type="checkbox"
        :value="value"
        :checked="isInitiallyChecked"
        :aria-label="selectRowLabel"
        :aria-labelledby="`${id} ${rowHeaderId}`"
      />
    </label>
  </td>
</template>
