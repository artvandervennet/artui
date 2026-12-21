<!--
  Type-only test file, checked by `pnpm typecheck:vue` (vue-tsc). Every line
  marked @vue-expect-error MUST be an error: if vue-tsc stops flagging one,
  the directive is unused and the check fails. Each one differs from a valid
  use above it in one thing only, so the error comes from the rule.
-->
<script setup lang="ts">
import { ref } from 'vue';

import Table from '../../../components/table/vue/table.vue';
import TableBody from '../../../components/table/vue/table-body.vue';
import TableCell from '../../../components/table/vue/table-cell.vue';
import TableColumnHeader from '../../../components/table/vue/table-column-header.vue';
import TableHead from '../../../components/table/vue/table-head.vue';
import TableRow from '../../../components/table/vue/table-row.vue';
import TableRowHeader from '../../../components/table/vue/table-row-header.vue';

import type { SortDirection } from '../../../components/table/table-element';

declare function translate(key: string): string;

const direction = ref<SortDirection | undefined>('ascending');
</script>

<template>
  <!-- Named by a caption, with a sortable column. -->
  <Table caption="Planets">
    <TableHead>
      <TableRow>
        <TableColumnHeader>Name</TableColumnHeader>
        <TableColumnHeader numeric sortable :sort-direction="direction" @sort-change="(next: SortDirection) => (direction = next)">Moons</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow>
        <TableRowHeader>Mars</TableRowHeader>
        <TableCell numeric>2</TableCell>
      </TableRow>
    </TableBody>
  </Table>

  <!-- A hidden caption, with every option. -->
  <Table
    caption="Planets"
    hide-caption
    sticky-header
    ascending-message="Gesorteerd op {column}, oplopend"
    :descending-message="translate('sorted-descending')"
    sortable-description="Sorteerbaar"
    class="planets"
  />

  <!-- Named by a visible heading, with attributes for the table and its cells. -->
  <Table aria-labelledby="planets-heading" aria-describedby="planets-note">
    <TableBody class="inner">
      <TableRow class="row">
        <TableRowHeader rowspan="2">Mars</TableRowHeader>
        <TableCell colspan="2">2</TableCell>
      </TableRow>
    </TableBody>
  </Table>

  <!-- @vue-expect-error a table needs a name: caption or aria-labelledby -->
  <Table />

  <!-- @vue-expect-error caption and aria-labelledby together: keep one -->
  <Table caption="Planets" aria-labelledby="planets-heading" />

  <!-- @vue-expect-error an empty caption names nothing -->
  <Table caption="" />

  <!-- @vue-expect-error aria-label is seen by nobody: use caption with hide-caption -->
  <Table aria-label="Planets" />

  <!-- @vue-expect-error hide-caption without a caption hides nothing -->
  <Table aria-labelledby="planets-heading" hide-caption />

  <!-- @vue-expect-error a message without {column} does not say which column -->
  <Table caption="Planets" ascending-message="Sorted" />

  <!-- @vue-expect-error a data table keeps its table role -->
  <Table caption="Planets" role="presentation" />

  <!-- @vue-expect-error sort-direction needs sortable -->
  <TableColumnHeader sort-direction="ascending">Moons</TableColumnHeader>

  <!-- @vue-expect-error a sortable column needs @sort-change: the app sorts the rows -->
  <TableColumnHeader sortable>Moons</TableColumnHeader>

  <!-- @vue-expect-error aria-sort is "ascending" or "descending" -->
  <TableColumnHeader sortable sort-direction="none" @sort-change="() => {}">Moons</TableColumnHeader>

  <!-- @vue-expect-error the component sets the scope -->
  <TableColumnHeader scope="row">Moons</TableColumnHeader>

  <!-- @vue-expect-error aria-sort comes from sort-direction -->
  <TableColumnHeader aria-sort="ascending">Moons</TableColumnHeader>

  <!-- @vue-expect-error the component sets the scope -->
  <TableRowHeader scope="col">Mars</TableRowHeader>
</template>
