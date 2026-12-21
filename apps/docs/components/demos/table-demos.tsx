'use client';

import { Pagination, Table, type TableSort } from '@artui/registry';
import { useEffect, useId, useState } from 'react';

export interface Planet {
  name: string;
  type: 'Rocky' | 'Gas giant' | 'Ice giant';
  moons: number;
  /** Mean distance from the Sun, in millions of km. */
  distance: number;
  /** Equatorial diameter, in km. */
  diameter: number;
  /** Hours in one turn. */
  day: number;
  /** Earth days in one orbit. */
  year: number;
}

export const PLANETS: Planet[] = [
  {
    name: 'Mercury',
    type: 'Rocky',
    moons: 0,
    distance: 57.9,
    diameter: 4879,
    day: 4222.6,
    year: 88,
  },
  {
    name: 'Venus',
    type: 'Rocky',
    moons: 0,
    distance: 108.2,
    diameter: 12104,
    day: 2802,
    year: 224.7,
  },
  {
    name: 'Earth',
    type: 'Rocky',
    moons: 1,
    distance: 149.6,
    diameter: 12756,
    day: 24,
    year: 365.2,
  },
  { name: 'Mars', type: 'Rocky', moons: 2, distance: 227.9, diameter: 6792, day: 24.7, year: 687 },
  {
    name: 'Jupiter',
    type: 'Gas giant',
    moons: 95,
    distance: 778.5,
    diameter: 142984,
    day: 9.9,
    year: 4331,
  },
  {
    name: 'Saturn',
    type: 'Gas giant',
    moons: 146,
    distance: 1432,
    diameter: 120536,
    day: 10.7,
    year: 10747,
  },
  {
    name: 'Uranus',
    type: 'Ice giant',
    moons: 28,
    distance: 2867,
    diameter: 51118,
    day: 17.2,
    year: 30589,
  },
  {
    name: 'Neptune',
    type: 'Ice giant',
    moons: 16,
    distance: 4515,
    diameter: 49528,
    day: 16.1,
    year: 59800,
  },
];

export const NUMBER = new Intl.NumberFormat('en');

const BUTTON =
  'inline-flex min-h-11 items-center rounded-md border border-fd-border bg-fd-background px-3 text-sm hover:bg-fd-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary';

export function TableUsageDemo() {
  return (
    <Table caption="Moons per planet">
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader>Planet</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        {PLANETS.slice(2, 5).map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

export function TableSortableDemo() {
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
        {PLANETS.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell>{planet.type}</Table.Cell>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
            <Table.Cell numeric sortValue={planet.distance}>
              {NUMBER.format(planet.distance)} million km
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

const PAGE_SIZE = 3;

/** Stands in for a server: sorts and pages after a short wait. */
function fetchPlanets(sort: TableSort | null, page: number): Promise<Planet[]> {
  const factor = sort?.direction === 'descending' ? -1 : 1;
  const sorted = [...PLANETS].sort((a, b) =>
    sort?.column === 'moons' ? factor * (a.moons - b.moons) : factor * a.name.localeCompare(b.name),
  );
  const rows = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  return new Promise((resolve) => setTimeout(() => resolve(rows), 400));
}

export function TableServerDemo() {
  const headingId = useId();
  const [sort, setSort] = useState<TableSort | null>({ column: 'name', direction: 'ascending' });
  const [page, setPage] = useState(1);
  const [rows, setRows] = useState<Planet[]>(PLANETS.slice(0, PAGE_SIZE));
  const [isLoading, setIsLoading] = useState(false);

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

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <h3 id={headingId} tabIndex={-1} className="m-0 text-base font-semibold">
        Planets, page {page} of {Math.ceil(PLANETS.length / PAGE_SIZE)}
      </h3>
      <Table
        aria-labelledby={headingId}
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
            <Table.ColumnHeader numeric column="moons">
              Moons
            </Table.ColumnHeader>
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
      <Pagination
        aria-label="Planet pages"
        page={page}
        pageCount={Math.ceil(PLANETS.length / PAGE_SIZE)}
        onPageChange={setPage}
        results={headingId}
      />
    </div>
  );
}

export function TableSelectionDemo() {
  const [selected, setSelected] = useState<string[]>(['Earth']);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Table caption="Planets" selectedRows={selected} onSelectionChange={setSelected}>
        <Table.Head>
          <Table.Row>
            <Table.SelectAllHeader />
            <Table.ColumnHeader>Planet</Table.ColumnHeader>
            <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {PLANETS.slice(0, 5).map((planet) => (
            <Table.Row key={planet.name}>
              <Table.SelectCell rowKey={planet.name} />
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <div className="flex items-center gap-3 text-sm">
        <span>{selected.length} selected</span>
        <button type="button" className={BUTTON} onClick={() => setSelected([])}>
          Clear selection
        </button>
      </div>
    </div>
  );
}

export function TableActionsDemo() {
  const [message, setMessage] = useState('');

  return (
    <div className="flex w-full flex-col items-center gap-3">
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
          {PLANETS.slice(2, 5).map((planet) => (
            <Table.Row key={planet.name}>
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
              <Table.Cell>
                <button
                  type="button"
                  className={BUTTON}
                  onClick={() => setMessage(`Editing ${planet.name}`)}
                >
                  Edit <span data-visually-hidden="">{planet.name}</span>
                </button>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <p role="status" className="m-0 min-h-5 text-sm">
        {message}
      </p>
    </div>
  );
}

export function TableFilterDemo() {
  const inputId = useId();
  const [query, setQuery] = useState('');
  const rows = PLANETS.filter((planet) =>
    planet.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-col gap-1 self-stretch sm:self-center">
        <label htmlFor={inputId} className="text-sm font-medium">
          Filter planets
        </label>
        <input
          id={inputId}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-11 rounded-md border border-fd-border bg-fd-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary"
        />
      </div>
      <Table caption="Planets" sortable>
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
    </div>
  );
}

export function TableWideDemo() {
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
        {PLANETS.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
            <Table.Cell numeric sortValue={planet.distance}>
              {NUMBER.format(planet.distance)}
            </Table.Cell>
            <Table.Cell numeric sortValue={planet.diameter}>
              {NUMBER.format(planet.diameter)}
            </Table.Cell>
            <Table.Cell numeric sortValue={planet.day}>
              {NUMBER.format(planet.day)}
            </Table.Cell>
            <Table.Cell numeric sortValue={planet.year}>
              {NUMBER.format(planet.year)}
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}
