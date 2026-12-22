import { useState } from 'react';

import { Table } from '@/components/ui/react/table';

const planets = [
  { id: 'mercury', name: 'Mercury', moons: 0 },
  { id: 'venus', name: 'Venus', moons: 0 },
  { id: 'earth', name: 'Earth', moons: 1 },
  { id: 'mars', name: 'Mars', moons: 2 },
  { id: 'jupiter', name: 'Jupiter', moons: 95 },
];

export function PlanetSelection() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <>
      <Table caption="Planets" selectedRows={selected} onSelectionChange={setSelected}>
        <Table.Head>
          <Table.Row>
            <Table.SelectAllHeader />
            <Table.ColumnHeader>Planet</Table.ColumnHeader>
            <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {planets.map((planet) => (
            <Table.Row key={planet.id}>
              <Table.SelectCell rowKey={planet.id} />
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <p>{selected.length} selected</p>
    </>
  );
}
