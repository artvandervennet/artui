import { useEffect, useState } from 'react';

import { Pagination } from '@/components/ui/react/pagination';
import { Table, type TableSort } from '@/components/ui/react/table';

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
const PAGE_SIZE = 3;

export function PlanetPages() {
  const [sort, setSort] = useState<TableSort | null>({ column: 'name', direction: 'ascending' });
  const [page, setPage] = useState(1);
  const { rows, isLoading } = usePlanets({ sort, page }); // your data hook

  return (
    <>
      <h2 id="planets-heading" tabIndex={-1}>Planets, page {page}</h2>
      <Table
        aria-labelledby="planets-heading"
        sortable
        sort={sort}
        onSortChange={(next) => {
          setSort(next);
          setPage(1);
        }}
        busy={isLoading}
      >
        <Table.Head>
          <Table.Row>
            <Table.ColumnHeader column="name">Planet</Table.ColumnHeader>
            <Table.ColumnHeader column="moons" numeric>Moons</Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {rows.map((planet) => (
            <Table.Row key={planet.name}>
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <Pagination aria-label="Planet pages" page={page} pageCount={3} onPageChange={setPage} results="planets-heading" />
    </>
  );
}

function usePlanets({ sort, page }: { sort: TableSort | null; page: number }) {
  const [rows, setRows] = useState<Planet[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isCurrent = true;
    setIsLoading(true);
    fetchPlanets(sort, page).then((next) => {
      if (!isCurrent) return;
      setRows(next);
      setIsLoading(false);
    });
    return () => {
      isCurrent = false;
    };
  }, [sort, page]);

  return { rows, isLoading };
}

/** Stands in for a server: sorts and pages after a short wait. */
function fetchPlanets(sort: TableSort | null, page: number): Promise<Planet[]> {
  const factor = sort?.direction === 'descending' ? -1 : 1;
  const sorted = [...PLANETS].sort((a, b) =>
    sort?.column === 'moons' ? factor * (a.moons - b.moons) : factor * a.name.localeCompare(b.name),
  );
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return new Promise((resolve) => setTimeout(() => resolve(rows), 400));
}
