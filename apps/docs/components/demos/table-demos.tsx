'use client';

import { type SortDirection, Table } from '@artui/registry';
import { createElement, useState } from 'react';

interface Planet {
  name: string;
  moons: number;
  /** Mean distance from the Sun, in millions of km. */
  distance: number;
  /** ISO date and how it reads, for the planets found with a telescope. */
  discovered: { date: string; text: string } | null;
}

const PLANETS: Planet[] = [
  { name: 'Mercury', moons: 0, distance: 57.9, discovered: null },
  { name: 'Venus', moons: 0, distance: 108.2, discovered: null },
  { name: 'Earth', moons: 1, distance: 149.6, discovered: null },
  { name: 'Mars', moons: 2, distance: 227.9, discovered: null },
  { name: 'Jupiter', moons: 95, distance: 778.5, discovered: null },
  { name: 'Saturn', moons: 146, distance: 1432, discovered: null },
  {
    name: 'Uranus',
    moons: 28,
    distance: 2867,
    discovered: { date: '1781-03-13', text: '13 March 1781' },
  },
  {
    name: 'Neptune',
    moons: 16,
    distance: 4515,
    discovered: { date: '1846-09-23', text: '23 September 1846' },
  },
];

const NUMBER = new Intl.NumberFormat('en');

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
            <Table.Cell>{planet.name}</Table.Cell>
            <Table.Cell numeric>{planet.moons}</Table.Cell>
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

export function TableRowHeadersDemo() {
  return (
    <Table caption="Opening hours" hideCaption>
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader>Day</Table.ColumnHeader>
          <Table.ColumnHeader>Shop</Table.ColumnHeader>
          <Table.ColumnHeader>Workshop</Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <Table.Body>
        <Table.Row>
          <Table.RowHeader>Monday</Table.RowHeader>
          <Table.Cell>Closed</Table.Cell>
          <Table.Cell>Closed</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.RowHeader>Tuesday to Friday</Table.RowHeader>
          <Table.Cell>9:00 to 18:00</Table.Cell>
          <Table.Cell>8:00 to 16:00</Table.Cell>
        </Table.Row>
        <Table.Row>
          <Table.RowHeader>Saturday</Table.RowHeader>
          <Table.Cell>10:00 to 17:00</Table.Cell>
          <Table.Cell>By appointment</Table.Cell>
        </Table.Row>
      </Table.Body>
    </Table>
  );
}

type SortColumn = 'name' | 'moons';

export function TableSortableDemo() {
  const [sort, setSort] = useState<{ column: SortColumn; direction: SortDirection }>({
    column: 'name',
    direction: 'ascending',
  });
  const rows = [...PLANETS].sort((a, b) => {
    const order = sort.column === 'name' ? a.name.localeCompare(b.name) : a.moons - b.moons;
    return sort.direction === 'ascending' ? order : -order;
  });

  function getHeaderProps(column: SortColumn) {
    return {
      sortable: true as const,
      sortDirection: sort.column === column ? sort.direction : undefined,
      onSortChange: (direction: SortDirection) => setSort({ column, direction }),
    };
  }

  return (
    <Table caption="Planets">
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader {...getHeaderProps('name')}>Planet</Table.ColumnHeader>
          <Table.ColumnHeader numeric {...getHeaderProps('moons')}>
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
  );
}

/**
 * The element markup as plain HTML writes it: the element sorts the rows
 * itself. React hydrates this markup, so what the element adds before that
 * is written out (aria-description, the caption id) or allowed (the scroll
 * region on the host).
 */
export function TableSortRowsDemo() {
  return createElement(
    'artui-table',
    { 'sort-rows': '', suppressHydrationWarning: true },
    <table>
      <caption id="sort-rows-demo-caption">Planets</caption>
      <thead>
        <tr>
          <th scope="col">
            <button type="button" aria-description="Sortable">
              Planet
            </button>
          </th>
          <th scope="col" data-numeric="">
            <button type="button" aria-description="Sortable">
              Distance from the Sun
            </button>
          </th>
          <th scope="col">
            <button type="button" aria-description="Sortable">
              Discovered
            </button>
          </th>
        </tr>
      </thead>
      <tbody>
        {PLANETS.map((planet) => (
          <tr key={planet.name}>
            <th scope="row">{planet.name}</th>
            <td data-numeric="" data-sort-value={planet.distance}>
              {NUMBER.format(planet.distance)} million km
            </td>
            {/* Known since antiquity: sorts before every date. */}
            <td data-sort-value={planet.discovered ? undefined : '0'}>
              {planet.discovered ? (
                <time dateTime={planet.discovered.date}>{planet.discovered.text}</time>
              ) : (
                'In antiquity'
              )}
            </td>
          </tr>
        ))}
      </tbody>
    </table>,
  );
}

export function TableWideDemo() {
  return (
    <Table caption="Planets in numbers" stickyHeader>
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
        {WIDE_ROWS.map(([name, ...values]) => (
          <Table.Row key={name}>
            <Table.RowHeader>{name}</Table.RowHeader>
            {values.map((value, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: the columns are fixed
              <Table.Cell key={index} numeric>
                {NUMBER.format(value)}
              </Table.Cell>
            ))}
          </Table.Row>
        ))}
      </Table.Body>
    </Table>
  );
}

const WIDE_ROWS: [string, number, number, number, number, number][] = [
  ['Mercury', 0, 57.9, 4879, 4222.6, 88],
  ['Venus', 0, 108.2, 12104, 2802, 224.7],
  ['Earth', 1, 149.6, 12756, 24, 365.2],
  ['Mars', 2, 227.9, 6792, 24.7, 687],
  ['Jupiter', 95, 778.5, 142984, 9.9, 4331],
  ['Saturn', 146, 1432, 120536, 10.7, 10747],
  ['Uranus', 28, 2867, 51118, 17.2, 30589],
  ['Neptune', 16, 4515, 49528, 16.1, 59800],
];
