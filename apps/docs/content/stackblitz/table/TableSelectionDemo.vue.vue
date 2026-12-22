<script setup lang="ts">
import { ref } from 'vue';

import Table from '@/components/ui/vue/table.vue';
import TableBody from '@/components/ui/vue/table-body.vue';
import TableCell from '@/components/ui/vue/table-cell.vue';
import TableColumnHeader from '@/components/ui/vue/table-column-header.vue';
import TableHead from '@/components/ui/vue/table-head.vue';
import TableRow from '@/components/ui/vue/table-row.vue';
import TableRowHeader from '@/components/ui/vue/table-row-header.vue';
import TableSelectAllHeader from '@/components/ui/vue/table-select-all-header.vue';
import TableSelectCell from '@/components/ui/vue/table-select-cell.vue';

const planets = [
  { id: 'mercury', name: 'Mercury', moons: 0 },
  { id: 'venus', name: 'Venus', moons: 0 },
  { id: 'earth', name: 'Earth', moons: 1 },
  { id: 'mars', name: 'Mars', moons: 2 },
  { id: 'jupiter', name: 'Jupiter', moons: 95 },
];

const selected = ref<string[]>([]);
</script>

<template>
  <Table caption="Planets" :selected-rows="selected" @selection-change="selected = $event">
    <TableHead>
      <TableRow>
        <TableSelectAllHeader />
        <TableColumnHeader>Planet</TableColumnHeader>
        <TableColumnHeader numeric>Moons</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow v-for="planet in planets" :key="planet.id">
        <TableSelectCell :row-key="planet.id" />
        <TableRowHeader>{{ planet.name }}</TableRowHeader>
        <TableCell numeric>{{ planet.moons }}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
  <p>{{ selected.length }} selected</p>
</template>
