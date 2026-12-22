import { Table } from '@/components/ui/react/table';

const PLANETS = [
  { name: 'Earth', moons: 1 },
  { name: 'Mars', moons: 2 },
];

export function App() {
  return <MoonsTable planets={PLANETS} />;
}

export function MoonsTable({ planets }: { planets: { name: string; moons: number }[] }) {
  return (
    <Table caption="Moons per planet">
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader>Planet</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {planets.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}
