<script setup lang="ts">
import { ref } from 'vue';
import { type Ref, watchEffect } from 'vue';

import Pagination from '@/components/ui/vue/pagination.vue';
import Table from '@/components/ui/vue/table.vue';
import TableBody from '@/components/ui/vue/table-body.vue';
import TableCell from '@/components/ui/vue/table-cell.vue';
import TableColumnHeader from '@/components/ui/vue/table-column-header.vue';
import TableHead from '@/components/ui/vue/table-head.vue';
import TableRow from '@/components/ui/vue/table-row.vue';
import TableRowHeader from '@/components/ui/vue/table-row-header.vue';

import type { TableSort } from '@/components/ui/vue/table.vue';

interface Planet {
  name: string;
  moons: number;
}

const PLANETS: Planet[] = [
  { name: 'Mercury', moons: 0 },
  { name: 'Venus', moons: 0 },
  { name: 'Earth', moons: 1 },
  { name: 'Mars', moons: 2 },
  { name: 'Jupiter', moons: 95 },
  { name: 'Saturn', moons: 146 },
  { name: 'Uranus', moons: 28 },
  { name: 'Neptune', moons: 16 },
];
const PAGE_SIZE = 3;

const sort = ref<TableSort | null>({ column: 'name', direction: 'ascending' });
const page = ref(1);
const { rows, isLoading } = usePlanets(sort, page); // your data composable

function sortBy(next: TableSort) {
  sort.value = next;
  page.value = 1;
}

function usePlanets(sort: Ref<TableSort | null>, page: Ref<number>) {
  const rows = ref<Planet[]>([]);
  const isLoading = ref(true);

  watchEffect((onCleanup) => {
    let isCurrent = true;
    onCleanup(() => {
      isCurrent = false;
    });
    isLoading.value = true;
    fetchPlanets(sort.value, page.value).then((next) => {
      if (!isCurrent) return;
      rows.value = next;
      isLoading.value = false;
    });
  });

  return { rows, isLoading };
}

/** Stands in for a server: sorts and pages after a short wait. */
function fetchPlanets(sort: TableSort | null, page: number): Promise<Planet[]> {
  const factor = sort?.direction === 'descending' ? -1 : 1;
  const sorted = [...PLANETS].sort((a, b) =>
    sort?.column === 'moons' ? factor * (a.moons - b.moons) : factor * a.name.localeCompare(b.name),
  );
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return new Promise((resolve) => setTimeout(() => resolve(rows), 400));
}
</script>

<template>
  <h2 id="planets-heading" tabindex="-1">Planets, page {{ page }}</h2>
  <Table aria-labelledby="planets-heading" sortable :sort="sort" :busy="isLoading" @sort-change="sortBy">
    <TableHead>
      <TableRow>
        <TableColumnHeader column="name">Planet</TableColumnHeader>
        <TableColumnHeader column="moons" numeric>Moons</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow v-for="planet in rows" :key="planet.name">
        <TableRowHeader>{{ planet.name }}</TableRowHeader>
        <TableCell numeric>{{ planet.moons }}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
  <Pagination aria-label="Planet pages" :page="page" :page-count="3" results="planets-heading" @page-change="page = $event" />
</template>
