'use client';

import { type SortDirection, Table } from '@artui/registry';
import { useState } from 'react';

import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;

const PLANETS = [
  { name: 'Mercury', moons: 0 },
  { name: 'Earth', moons: 1 },
  { name: 'Mars', moons: 2 },
  { name: 'Jupiter', moons: 95 },
];

interface Settings {
  caption: string;
  hideCaption: boolean;
  sortable: boolean;
  stickyHeader: boolean;
}

export function TablePlayground() {
  const [caption, setCaption] = useState('Moons per planet');
  const [hideCaption, setHideCaption] = useState(false);
  const [sortable, setSortable] = useState(true);
  const [stickyHeader, setStickyHeader] = useState(false);
  const [direction, setDirection] = useState<SortDirection | undefined>(undefined);

  const settings: Settings = { caption, hideCaption, sortable, stickyHeader };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };
  const rows = direction
    ? [...PLANETS].sort((a, b) => (direction === 'ascending' ? 1 : -1) * (a.moons - b.moons))
    : PLANETS;
  const sortProps = sortable
    ? { sortable: true as const, sortDirection: direction, onSortChange: setDirection }
    : {};

  return (
    <Playground
      previewClass="bg-fd-card p-8 min-h-[200px] flex items-center justify-center"
      preview={
        <div className="w-full max-w-sm">
          <Table caption={caption} hideCaption={hideCaption} stickyHeader={stickyHeader}>
            <Table.Head>
              <Table.Row>
                <Table.ColumnHeader>Planet</Table.ColumnHeader>
                <Table.ColumnHeader numeric {...sortProps}>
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
        </div>
      }
      code={code}
      controls={
        <>
          <PlaygroundTextField
            label="caption"
            value={caption}
            onChange={setCaption}
            placeholder="Name the table…"
            hint={
              caption.trim() === '' ? (
                <p className="text-xs text-amber-600 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="hideCaption"
            options={BOOLEAN_OPTIONS}
            value={hideCaption ? 'true' : 'false'}
            onChange={(value) => setHideCaption(value === 'true')}
          />
          <PlaygroundToggle
            label="sortable"
            options={BOOLEAN_OPTIONS}
            value={sortable ? 'true' : 'false'}
            onChange={(value) => setSortable(value === 'true')}
          />
          <PlaygroundToggle
            label="stickyHeader"
            options={BOOLEAN_OPTIONS}
            value={stickyHeader ? 'true' : 'false'}
            onChange={(value) => setStickyHeader(value === 'true')}
          />
        </>
      }
    />
  );
}

function getReactCode(settings: Settings): string {
  const tableProps = [`caption="${settings.caption}"`];
  if (settings.hideCaption) tableProps.push('hideCaption');
  if (settings.stickyHeader) tableProps.push('stickyHeader');
  const moonsHeader = settings.sortable
    ? [
        '<Table.ColumnHeader',
        '  numeric',
        '  sortable',
        '  sortDirection={direction}',
        '  onSortChange={setDirection}',
        '>',
        '  Moons',
        '</Table.ColumnHeader>',
      ]
    : ['<Table.ColumnHeader numeric>Moons</Table.ColumnHeader>'];
  return [
    `<Table ${tableProps.join(' ')}>`,
    '  <Table.Head>',
    '    <Table.Row>',
    '      <Table.ColumnHeader>Planet</Table.ColumnHeader>',
    indent(moonsHeader.join('\n'), 3),
    '    </Table.Row>',
    '  </Table.Head>',
    '  <Table.Body>',
    '    {planets.map((planet) => (',
    '      <Table.Row key={planet.name}>',
    '        <Table.RowHeader>{planet.name}</Table.RowHeader>',
    '        <Table.Cell numeric>{planet.moons}</Table.Cell>',
    '      </Table.Row>',
    '    ))}',
    '  </Table.Body>',
    '</Table>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const tableProps = [`caption="${settings.caption}"`];
  if (settings.hideCaption) tableProps.push('hide-caption');
  if (settings.stickyHeader) tableProps.push('sticky-header');
  const moonsHeader = settings.sortable
    ? '<TableColumnHeader numeric sortable :sort-direction="direction" @sort-change="direction = $event">Moons</TableColumnHeader>'
    : '<TableColumnHeader numeric>Moons</TableColumnHeader>';
  return [
    '<template>',
    `  <Table ${tableProps.join(' ')}>`,
    '    <TableHead>',
    '      <TableRow>',
    '        <TableColumnHeader>Planet</TableColumnHeader>',
    `        ${moonsHeader}`,
    '      </TableRow>',
    '    </TableHead>',
    '    <TableBody>',
    '      <TableRow v-for="planet in planets" :key="planet.name">',
    '        <TableRowHeader>{{ planet.name }}</TableRowHeader>',
    '        <TableCell numeric>{{ planet.moons }}</TableCell>',
    '      </TableRow>',
    '    </TableBody>',
    '  </Table>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const hostAttributes = [
    ...(settings.sortable ? ['sort-rows'] : []),
    ...(settings.stickyHeader ? ['sticky-header'] : []),
  ];
  const captionAttribute = settings.hideCaption ? ' data-visually-hidden' : '';
  const moonsHeader = settings.sortable
    ? '<th scope="col" data-numeric><button type="button">Moons</button></th>'
    : '<th scope="col" data-numeric>Moons</th>';
  return [
    hostAttributes.length > 0 ? `<artui-table ${hostAttributes.join(' ')}>` : '<artui-table>',
    '  <table>',
    `    <caption${captionAttribute}>${settings.caption}</caption>`,
    '    <thead>',
    '      <tr>',
    '        <th scope="col">Planet</th>',
    `        ${moonsHeader}`,
    '      </tr>',
    '    </thead>',
    '    <tbody>',
    ...PLANETS.map(
      (planet) =>
        `      <tr><th scope="row">${planet.name}</th><td data-numeric>${planet.moons}</td></tr>`,
    ),
    '    </tbody>',
    '  </table>',
    '</artui-table>',
  ].join('\n');
}

function getAngularCode(markup: string): string {
  return [
    "import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';",
    '',
    '@Component({',
    "  selector: 'app-planets-table',",
    '  schemas: [CUSTOM_ELEMENTS_SCHEMA],',
    '  template: `',
    indent(markup, 2),
    '  `,',
    '})',
    'export class PlanetsTable {}',
  ].join('\n');
}

function indent(code: string, depth: number): string {
  const prefix = '  '.repeat(depth);
  return code
    .split('\n')
    .map((line) => prefix + line)
    .join('\n');
}
