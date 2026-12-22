import { useState } from 'react';

import { Table } from '@/components/ui/react/table';

const planets = [
  { name: 'Earth', moons: 1 },
  { name: 'Mars', moons: 2 },
  { name: 'Jupiter', moons: 95 },
];

type Planet = (typeof planets)[number];

export function PlanetActions() {
  const [message, setMessage] = useState('');

  function edit(planet: Planet) {
    setMessage(`Editing ${planet.name}`);
  }

  return (
    <>
      <Table caption="Planets">
        <Table.Head>
          <Table.Row>
            <Table.ColumnHeader>Planet</Table.ColumnHeader>
            <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
            <Table.ColumnHeader>
              <span data-visually-hidden="">Actions</span>
            </Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {planets.map((planet) => (
            <Table.Row key={planet.name}>
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
              <Table.Cell>
                <button type="button" onClick={() => edit(planet)}>
                  Edit <span data-visually-hidden="">{planet.name}</span>
                </button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <p role="status">{message}</p>
    </>
  );
}
