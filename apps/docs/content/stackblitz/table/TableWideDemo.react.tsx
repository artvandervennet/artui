import { Table } from '@/components/ui/react/table';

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

export function PlanetsInNumbers() {
  return (
    <Table caption="Planets in numbers" sortable stickyHeader stickyFirstColumn>
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader>Planet</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Distance from the Sun (million km)</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Diameter (km)</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Day length (hours)</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Year length (Earth days)</Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {planets.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
            <Table.Cell numeric sortValue={planet.distance}>{format(planet.distance)}</Table.Cell>
            <Table.Cell numeric sortValue={planet.diameter}>{format(planet.diameter)}</Table.Cell>
            <Table.Cell numeric sortValue={planet.day}>{format(planet.day)}</Table.Cell>
            <Table.Cell numeric sortValue={planet.year}>{format(planet.year)}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}
