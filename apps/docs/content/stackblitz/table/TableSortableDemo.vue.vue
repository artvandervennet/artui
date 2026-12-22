<script setup lang="ts">
import Table from '@/components/ui/vue/table.vue';
import TableBody from '@/components/ui/vue/table-body.vue';
import TableCell from '@/components/ui/vue/table-cell.vue';
import TableColumnHeader from '@/components/ui/vue/table-column-header.vue';
import TableHead from '@/components/ui/vue/table-head.vue';
import TableRow from '@/components/ui/vue/table-row.vue';
import TableRowHeader from '@/components/ui/vue/table-row-header.vue';

const planets = [
  { name: 'Mercury', type: 'Rocky', moons: 0, distance: 57.9 },
  { name: 'Venus', type: 'Rocky', moons: 0, distance: 108.2 },
  { name: 'Earth', type: 'Rocky', moons: 1, distance: 149.6 },
  { name: 'Mars', type: 'Rocky', moons: 2, distance: 227.9 },
  { name: 'Jupiter', type: 'Gas giant', moons: 95, distance: 778.5 },
  { name: 'Saturn', type: 'Gas giant', moons: 146, distance: 1432 },
  { name: 'Uranus', type: 'Ice giant', moons: 28, distance: 2867 },
  { name: 'Neptune', type: 'Ice giant', moons: 16, distance: 4515 },
];

const { format } = new Intl.NumberFormat('en');
</script>

<template>
  <Table caption="Planets" sortable>
    <TableHead>
      <TableRow>
        <TableColumnHeader>Planet</TableColumnHeader>
        <TableColumnHeader>Type</TableColumnHeader>
        <TableColumnHeader numeric>Moons</TableColumnHeader>
        <TableColumnHeader numeric>Distance from the Sun</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow v-for="planet in planets" :key="planet.name">
        <TableRowHeader>{{ planet.name }}</TableRowHeader>
        <TableCell>{{ planet.type }}</TableCell>
        <TableCell numeric>{{ planet.moons }}</TableCell>
        <TableCell numeric :sort-value="planet.distance">{{ format(planet.distance) }} million km</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
