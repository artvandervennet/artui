<script setup lang="ts">
import { ref } from 'vue';

import Table from '@/components/ui/vue/table.vue';
import TableBody from '@/components/ui/vue/table-body.vue';
import TableCell from '@/components/ui/vue/table-cell.vue';
import TableColumnHeader from '@/components/ui/vue/table-column-header.vue';
import TableHead from '@/components/ui/vue/table-head.vue';
import TableRow from '@/components/ui/vue/table-row.vue';
import TableRowHeader from '@/components/ui/vue/table-row-header.vue';

interface Planet {
  name: string;
  moons: number;
}

const planets: Planet[] = [
  { name: 'Earth', moons: 1 },
  { name: 'Mars', moons: 2 },
  { name: 'Jupiter', moons: 95 },
];

const message = ref('');

function edit(planet: Planet) {
  message.value = `Editing ${planet.name}`;
}
</script>

<template>
  <Table caption="Planets">
    <TableHead>
      <TableRow>
        <TableColumnHeader>Planet</TableColumnHeader>
        <TableColumnHeader numeric>Moons</TableColumnHeader>
        <TableColumnHeader><span data-visually-hidden>Actions</span></TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow v-for="planet in planets" :key="planet.name">
        <TableRowHeader>{{ planet.name }}</TableRowHeader>
        <TableCell numeric>{{ planet.moons }}</TableCell>
        <TableCell>
          <button type="button" @click="edit(planet)">Edit <span data-visually-hidden>{{ planet.name }}</span></button>
        </TableCell>
      </TableRow>
    </TableBody>
  </Table>
  <p role="status">{{ message }}</p>
</template>
