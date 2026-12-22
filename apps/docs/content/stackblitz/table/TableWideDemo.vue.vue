<script setup lang="ts">
import Table from '@/components/ui/vue/table.vue';
import TableBody from '@/components/ui/vue/table-body.vue';
import TableCell from '@/components/ui/vue/table-cell.vue';
import TableColumnHeader from '@/components/ui/vue/table-column-header.vue';
import TableHead from '@/components/ui/vue/table-head.vue';
import TableRow from '@/components/ui/vue/table-row.vue';
import TableRowHeader from '@/components/ui/vue/table-row-header.vue';

const planets = [
  { name: 'Mercury', moons: 0, distance: 57.9, diameter: 4879, day: 4222.6, year: 88 },
  { name: 'Venus', moons: 0, distance: 108.2, diameter: 12104, day: 2802, year: 224.7 },
  { name: 'Earth', moons: 1, distance: 149.6, diameter: 12756, day: 24, year: 365.2 },
  { name: 'Mars', moons: 2, distance: 227.9, diameter: 6792, day: 24.7, year: 687 },
  { name: 'Jupiter', moons: 95, distance: 778.5, diameter: 142984, day: 9.9, year: 4331 },
  { name: 'Saturn', moons: 146, distance: 1432, diameter: 120536, day: 10.7, year: 10747 },
  { name: 'Uranus', moons: 28, distance: 2867, diameter: 51118, day: 17.2, year: 30589 },
  { name: 'Neptune', moons: 16, distance: 4515, diameter: 49528, day: 16.1, year: 59800 },
];

const { format } = new Intl.NumberFormat('en');
</script>

<template>
  <Table caption="Planets in numbers" sortable sticky-header sticky-first-column>
    <TableHead>
      <TableRow>
        <TableColumnHeader>Planet</TableColumnHeader>
        <TableColumnHeader numeric>Moons</TableColumnHeader>
        <TableColumnHeader numeric>Distance from the Sun (million km)</TableColumnHeader>
        <TableColumnHeader numeric>Diameter (km)</TableColumnHeader>
        <TableColumnHeader numeric>Day length (hours)</TableColumnHeader>
        <TableColumnHeader numeric>Year length (Earth days)</TableColumnHeader>
      </TableRow>
    </TableHead>
    <TableBody>
      <TableRow v-for="planet in planets" :key="planet.name">
        <TableRowHeader>{{ planet.name }}</TableRowHeader>
        <TableCell numeric>{{ planet.moons }}</TableCell>
        <TableCell numeric :sort-value="planet.distance">{{ format(planet.distance) }}</TableCell>
        <TableCell numeric :sort-value="planet.diameter">{{ format(planet.diameter) }}</TableCell>
        <TableCell numeric :sort-value="planet.day">{{ format(planet.day) }}</TableCell>
        <TableCell numeric :sort-value="planet.year">{{ format(planet.year) }}</TableCell>
      </TableRow>
    </TableBody>
  </Table>
</template>
