'use client';

import { Pagination, Table, type TableSort } from '@artui/registry';
import { useEffect, useState } from 'react';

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
        <Table.Row>
          <Table.RowHeader>Earth</Table.RowHeader>
          <Table.Cell numeric>1</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.RowHeader>Mars</Table.RowHeader>
          <Table.Cell numeric>2</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  );
}

const SORTABLE_PLANETS = [
  { name: 'Mercury', type: 'Rocky', moons: 0, distance: 57.9 },
  { name: 'Earth', type: 'Rocky', moons: 1, distance: 149.6 },
  { name: 'Saturn', type: 'Gas giant', moons: 146, distance: 1432 },
  { name: 'Neptune', type: 'Ice giant', moons: 16, distance: 4515 },
];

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
        {SORTABLE_PLANETS.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell>{planet.type}</Table.Cell>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
            <Table.Cell numeric sortValue={planet.distance}>
              {planet.distance.toLocaleString('en')} million km
            </Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

const PAGED_PLANETS = PLANETS.slice(0, 6);

export function TableServerDemo() {
  const [sort, setSort] = useState<TableSort>({ column: 'name', direction: 'ascending' });
  const [page, setPage] = useState(1);
  const factor = sort.direction === 'ascending' ? 1 : -1;
  const rows = [...PAGED_PLANETS]
    .sort(
      (a, b) =>
        factor * (sort.column === 'moons' ? a.moons - b.moons : a.name.localeCompare(b.name)),
    )
    .slice(page * 3 - 3, page * 3);

  return (
    <div className="flex w-full flex-col items-center gap-4">
      <h2 id="planets" className="m-0 text-base font-semibold">
        Planets, page {page}
      </h2>
      <Table aria-labelledby="planets" sortable sort={sort} onSortChange={setSort}>
        <Table.Head>
          <Table.Row>
            <Table.ColumnHeader column="name">Planet</Table.ColumnHeader>
            <Table.ColumnHeader column="moons" numeric>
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
        pageCount={2}
        onPageChange={setPage}
        results="planets"
      />
    </div>
  );
}

const SELECTION_PLANETS = PLANETS.slice(2, 5);

export function TableSelectionDemo() {
  const [selected, setSelected] = useState<string[]>([]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <Table caption="Planets" onSelectionChange={setSelected}>
        <Table.Head>
          <Table.Row>
            <Table.SelectAllHeader />
            <Table.ColumnHeader>Planet</Table.ColumnHeader>
            <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {SELECTION_PLANETS.map((planet) => (
            <Table.Row key={planet.name}>
              <Table.SelectCell rowKey={planet.name} />
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table>
      <p className="m-0 text-sm">{selected.length} selected</p>
    </div>
  );
}

export function TableActionsDemo() {
  return (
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
        <Table.Row>
          <Table.RowHeader>Earth</Table.RowHeader>
          <Table.Cell numeric>1</Table.Cell>
          <Table.Cell>
            <button type="button" className={BUTTON}>
              Edit <span data-visually-hidden="">Earth</span>
            </button>
          </Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.RowHeader>Mars</Table.RowHeader>
          <Table.Cell numeric>2</Table.Cell>
          <Table.Cell>
            <button type="button" className={BUTTON}>
              Edit <span data-visually-hidden="">Mars</span>
            </button>
          </Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  );
}

const FILTER_PLANETS = PLANETS.slice(0, 5);

export function TableFilterDemo() {
  const [query, setQuery] = useState('');
  const [planets, setPlanets] = useState<Planet[]>([]);
  const rows = planets.filter((planet) => planet.name.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    setTimeout(() => setPlanets(FILTER_PLANETS), 1000);
  }, []);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="flex flex-col gap-1 self-stretch sm:self-center">
        <label htmlFor="filter" className="text-sm font-medium">
          Filter planets
        </label>
        <input
          id="filter"
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          className="min-h-11 rounded-md border border-fd-border bg-fd-background px-3 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fd-primary"
        />
      </div>
      <Table caption="Planets" busy={planets.length === 0}>
        <Table.Head>
          <Table.Row>
            <Table.ColumnHeader>Planet</Table.ColumnHeader>
            <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
          </Table.Row>
        </Table.Head>
        <Table.Body>
          {rows.map((planet) => (
            <Table.Row key={planet.name}>
              <Table.RowHeader>{planet.name}</Table.RowHeader>
              <Table.Cell numeric>{planet.moons}</Table.Cell>
            </Table.Row>
          ))}
          {rows.length === 0 && (
            <Table.Empty>
              {planets.length === 0 ? 'Loading…' : `No planet matches “${query}”`}
            </Table.Empty>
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
