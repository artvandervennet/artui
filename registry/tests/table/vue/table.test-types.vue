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
import TableEmpty from '../../../components/table/vue/table-empty.vue';
import TableHead from '../../../components/table/vue/table-head.vue';
import TableRow from '../../../components/table/vue/table-row.vue';
import TableRowHeader from '../../../components/table/vue/table-row-header.vue';
import TableSelectAllHeader from '../../../components/table/vue/table-select-all-header.vue';
import TableSelectCell from '../../../components/table/vue/table-select-cell.vue';

import type { TableSort } from '../../../components/table/vue/table.vue';

declare function translate(key: string): string;

const sort = ref<TableSort | null>(null);
const selected = ref<string[]>([]);
</script>

<template>
  <!-- Named by a caption, every column sortable, sorted by the element. -->
  <Table caption="Planets" sortable @sort-change="(next: TableSort) => next.column">
    <TableHead>
      <TableRow>
        <TableSelectAllHeader />
        <TableColumnHeader>Name</TableColumnHeader>
        <TableColumnHeader numeric column="moons">Moons</TableColumnHeader>
        <TableColumnHeader :sortable="false">Notes</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow>
        <TableSelectCell row-key="mars" />
        <TableRowHeader>Mars</TableRowHeader>
        <TableCell numeric :sort-value="2">2 moons</TableCell>
        <TableCell sort-value="2024-03-01">1 March</TableCell>
      </TableRow>
      <TableEmpty>No planets match</TableEmpty>
    </TableBody>
  </Table>

  <!-- Sorted and selected by the app. -->
  <Table
    caption="Planets"
    sortable
    :sort="sort"
    @sort-change="(next: TableSort) => (sort = next)"
    :selected-rows="selected"
    @selection-change="(next: string[]) => (selected = next)"
  >
    <TableHead>
      <TableRow>
        <TableColumnHeader sortable>Moons</TableColumnHeader>
      </TableRow>
    </TableHead>
  </Table>

  <!-- Loading, with a sticky first column and selection labels. -->
  <Table caption="Planets" busy sticky-first-column select-all-label="Alles selecteren" select-row-label="Selecteer" />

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

  <!-- @vue-expect-error a sort the app holds needs @sort-change: the app sorts the rows -->
  <Table caption="Planets" sortable :sort="sort" />

  <!-- @vue-expect-error a selection the app holds needs @selection-change -->
  <Table caption="Planets" :selected-rows="selected" />

  <!-- @vue-expect-error a row checkbox needs its row's key -->
  <TableSelectCell />

  <!-- @vue-expect-error the component sets the scope -->
  <TableColumnHeader scope="row">Moons</TableColumnHeader>

  <!-- @vue-expect-error aria-sort comes from the table's sort -->
  <TableColumnHeader aria-sort="ascending">Moons</TableColumnHeader>

  <!-- @vue-expect-error the component sets the scope -->
  <TableRowHeader scope="col">Mars</TableRowHeader>

  <!-- @vue-expect-error the row checkbox is named by the row header's id -->
  <TableRowHeader id="mars">Mars</TableRowHeader>
</template>
