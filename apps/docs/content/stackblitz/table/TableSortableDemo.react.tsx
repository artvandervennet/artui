import { Table } from '@/components/ui/react/table';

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

export function Planets() {
  return (
    <Table caption="Planets" sortable>
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader>Planet</Table.ColumnHeader>
          <Table.ColumnHeader>Type</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Distance from the Sun</Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {planets.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell>{planet.type}</Table.Cell>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
            <Table.Cell numeric sortValue={planet.distance}>{format(planet.distance)} million km</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}
