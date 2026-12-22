<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';

import Table from '@/components/ui/vue/table.vue';
import TableBody from '@/components/ui/vue/table-body.vue';
import TableCell from '@/components/ui/vue/table-cell.vue';
import TableColumnHeader from '@/components/ui/vue/table-column-header.vue';
import TableEmpty from '@/components/ui/vue/table-empty.vue';
import TableHead from '@/components/ui/vue/table-head.vue';
import TableRow from '@/components/ui/vue/table-row.vue';
import TableRowHeader from '@/components/ui/vue/table-row-header.vue';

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

const query = ref('');
const planets = ref<Planet[]>([]);
const isLoading = ref(true);
const rows = computed(() =>
  planets.value.filter((planet) => planet.name.toLowerCase().includes(query.value.toLowerCase())),
);

// Stands in for loading the planets from a server.
onMounted(() => {
  setTimeout(() => {
    planets.value = PLANETS;
    isLoading.value = false;
  }, 400);
});
</script>

<template>
  <label for="filter">Filter planets</label>
  <input id="filter" v-model="query" type="search">

  <Table caption="Planets" sortable :busy="isLoading">
    <TableHead>
      <TableRow>
        <TableColumnHeader>Planet</TableColumnHeader>
        <TableColumnHeader numeric>Moons</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableEmpty v-if="rows.length === 0">No planet matches “{{ query }}”</TableEmpty>
      <TableRow v-for="planet in rows" v-else :key="planet.name">
        <TableRowHeader>{{ planet.name }}</TableRowHeader>
        <TableCell numeric>{{ planet.moons }}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
