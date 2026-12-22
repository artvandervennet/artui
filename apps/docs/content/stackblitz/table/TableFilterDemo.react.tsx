import { useEffect, useId, useState } from 'react';

import { Table } from '@/components/ui/react/table';

const PLANETS = [
  { name: 'Mercury', moons: 0 },
  { name: 'Venus', moons: 0 },
  { name: 'Earth', moons: 1 },
  { name: 'Mars', moons: 2 },
  { name: 'Jupiter', moons: 95 },
  { name: 'Saturn', moons: 146 },
  { name: 'Uranus', moons: 28 },
  { name: 'Neptune', moons: 16 },
];

type Planet = (typeof PLANETS)[number];

export function PlanetFilter() {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const [planets, setPlanets] = useState<Planet[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Stands in for loading the planets from a server.
  useEffect(() => {
    const timer = setTimeout(() => {
      setPlanets(PLANETS);
      setIsLoading(false);
    }, 400);
    return () => clearTimeout(timer);
  }, []);

  const rows = planets.filter((planet) => planet.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <>
      <label htmlFor={inputId}>Filter planets</label>
      <input id={inputId} type="search" value={query} onChange={(event) => setQuery(event.target.value)} />

      <Table caption="Planets" sortable busy={isLoading}>
        <Table.Head>
          <Table.Row>
            <Table.ColumnHeader>Planet</Table.ColumnHeader>
            <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {rows.length === 0 ? (
            <Table.Empty>No planet matches “{query}”</Table.Empty>
          ) : (
            rows.map((planet) => (
              <Table.Row key={planet.name}>
                <Table.RowHeader>{planet.name}</Table.RowHeader>
                <Table.Cell numeric>{planet.moons}</Table.Cell>
              </Table.Row>
            ))
          )}
        </Table.Body>
      </Table>
    </>
  );
}
