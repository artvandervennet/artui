<script setup lang="ts">
/**
 * The header of the selection column, `<th scope="col">` with the
 * select-all checkbox. The element keeps it checked, mixed or clear from the
 * row checkboxes. Attributes go to the `<th>`.
 */
import { useRequiredInject } from '../../../lib/vue/use-required-inject';
import { TABLE_CONTEXT } from './table.vue';

import type { ThHTMLAttributes } from 'vue';

// Attributes reach the <th> as fallthrough; vue-tsc still checks them.
defineProps</* @vue-ignore */ Omit<ThHTMLAttributes, 'scope'>>();
defineSlots<Record<string, never>>();
const { selectAllLabel } = useRequiredInject(TABLE_CONTEXT, '[artui] <TableSelectAllHeader> must be rendered inside <Table>.');
</script>

<template>
  <th scope="col">
    <label><input type="checkbox" :aria-label="selectAllLabel" /></label>
  </th>
</template>
