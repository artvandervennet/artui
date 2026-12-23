'use client';

import { Table } from '@artui/registry';

import { NUMBER, PLANETS } from '@/components/demos/table-demos';
import {
  Playground,
  type PlaygroundCode,
  PlaygroundTextField,
  PlaygroundToggle,
} from '@/components/playground';
import { usePlaygroundState } from '@/components/preview/use-playground-state';

const BOOLEAN_OPTIONS = ['false', 'true'] as const;

const ROWS = PLANETS.slice(0, 6);
const PLANETS_CODE = [
  'const planets = [',
  ...ROWS.map(
    ({ name, type, moons, distance }) =>
      `  { name: '${name}', type: '${type}', moons: ${moons}, distance: ${distance} },`,
  ),
  '];',
];

interface Settings {
  caption: string;
  hideCaption: boolean;
  sortable: boolean;
  selectable: boolean;
  busy: boolean;
}

export function TablePlayground() {
  const [caption, setCaption] = usePlaygroundState('table:caption', 'Planets');
  const [hideCaption, setHideCaption] = usePlaygroundState('table:hideCaption', false);
  const [sortable, setSortable] = usePlaygroundState('table:sortable', true);
  const [selectable, setSelectable] = usePlaygroundState('table:selectable', false);
  const [busy, setBusy] = usePlaygroundState('table:busy', false);

  const settings: Settings = {
    caption: escapeHtml(caption),
    hideCaption,
    sortable,
    selectable,
    busy,
  };
  const markup = getMarkup(settings);
  const code: PlaygroundCode = {
    html: markup,
    react: getReactCode(settings),
    vue: getVueCode(settings),
    svelte: markup,
    angular: getAngularCode(markup),
  };

  return (
    <Playground
      name="TablePlayground"
      isStacked
      previewClass="bg-fd-card p-4 sm:p-8 min-h-[200px] flex items-center justify-center"
      preview={
        // A new table when sorting or selection is switched, so the order the
        // element gave the rows does not outlive its sort buttons.
        <div className="w-full max-w-2xl" key={`${sortable}-${selectable}`}>
          <Table
            caption={caption}
            hideCaption={hideCaption}
            sortable={sortable}
            busy={busy}
            onSelectionChange={selectable ? () => {} : undefined}
          >
            <Table.Head>
              <Table.Row>
                {selectable ? <Table.SelectAllHeader /> : null}
                <Table.ColumnHeader>Planet</Table.ColumnHeader>
                <Table.ColumnHeader>Type</Table.ColumnHeader>
                <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
                <Table.ColumnHeader numeric>Distance from the Sun</Table.ColumnHeader>
              </Table.Row>
            </Table.Head>
            <Table.Body>
              {ROWS.map((planet) => (
                <Table.Row key={planet.name}>
                  {selectable ? <Table.SelectCell rowKey={planet.name} /> : null}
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
                <p className="text-xs text-amber-800 dark:text-amber-400">
                  &#9888; No name: the error overlay appears in development
                </p>
              ) : undefined
            }
          />
          <PlaygroundToggle
            label="sortable"
            options={BOOLEAN_OPTIONS}
            value={sortable ? 'true' : 'false'}
            onChange={(value) => setSortable(value === 'true')}
          />
          <PlaygroundToggle
            label="row selection"
            options={BOOLEAN_OPTIONS}
            value={selectable ? 'true' : 'false'}
            onChange={(value) => setSelectable(value === 'true')}
          />
          <PlaygroundToggle
            label="busy"
            options={BOOLEAN_OPTIONS}
            value={busy ? 'true' : 'false'}
            onChange={(value) => setBusy(value === 'true')}
          />
          <PlaygroundToggle
            label="hideCaption"
            options={BOOLEAN_OPTIONS}
            value={hideCaption ? 'true' : 'false'}
            onChange={(value) => setHideCaption(value === 'true')}
          />
        </>
      }
    />
  );
}

function getReactCode(settings: Settings): string {
  const tableProps = [`caption="${settings.caption}"`];
  if (settings.hideCaption) tableProps.push('hideCaption');
  if (settings.sortable) tableProps.push('sortable');
  if (settings.busy) tableProps.push('busy');
  if (settings.selectable)
    tableProps.push('selectedRows={selected}', 'onSelectionChange={setSelected}');
  return [
    ...PLANETS_CODE,
    ...(settings.selectable ? ['const [selected, setSelected] = useState<string[]>([]);'] : []),
    '',
    `<Table ${tableProps.join(' ')}>`,
    '  <Table.Head>',
    '    <Table.Row>',
    ...(settings.selectable ? ['      <Table.SelectAllHeader />'] : []),
    '      <Table.ColumnHeader>Planet</Table.ColumnHeader>',
    '      <Table.ColumnHeader>Type</Table.ColumnHeader>',
    '      <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>',
    '      <Table.ColumnHeader numeric>Distance from the Sun</Table.ColumnHeader>',
    '    </Table.Row>',
    '  </Table.Head>',
    '  <Table.Body>',
    '    {planets.map((planet) => (',
    '      <Table.Row key={planet.name}>',
    ...(settings.selectable ? ['        <Table.SelectCell rowKey={planet.name} />'] : []),
    '        <Table.RowHeader>{planet.name}</Table.RowHeader>',
    '        <Table.Cell>{planet.type}</Table.Cell>',
    '        <Table.Cell numeric>{planet.moons}</Table.Cell>',
    '        <Table.Cell numeric sortValue={planet.distance}>',
    "          {planet.distance.toLocaleString('en')} million km",
    '        </Table.Cell>',
    '      </Table.Row>',
    '    ))}',
    '  </Table.Body>',
    '</Table>',
  ].join('\n');
}

function getVueCode(settings: Settings): string {
  const tableProps = [`caption="${settings.caption}"`];
  if (settings.hideCaption) tableProps.push('hide-caption');
  if (settings.sortable) tableProps.push('sortable');
  if (settings.busy) tableProps.push('busy');
  if (settings.selectable)
    tableProps.push(':selected-rows="selected"', '@selection-change="selected = $event"');
  const parts = [
    'Table',
    'TableBody',
    'TableCell',
    'TableColumnHeader',
    'TableHead',
    'TableRow',
    'TableRowHeader',
  ];
  if (settings.selectable) parts.push('TableSelectAllHeader', 'TableSelectCell');
  return [
    '<script setup lang="ts">',
    ...(settings.selectable ? ["import { ref } from 'vue';", ''] : []),
    ...parts.map((part) => `import ${part} from '@/components/ui/vue/${toFileName(part)}.vue';`),
    '',
    ...PLANETS_CODE,
    ...(settings.selectable ? ['const selected = ref<string[]>([]);'] : []),
    '</script>',
    '',
    '<template>',
    `  <Table ${tableProps.join(' ')}>`,
    '    <TableHead>',
    '      <TableRow>',
    ...(settings.selectable ? ['        <TableSelectAllHeader />'] : []),
    '        <TableColumnHeader>Planet</TableColumnHeader>',
    '        <TableColumnHeader>Type</TableColumnHeader>',
    '        <TableColumnHeader numeric>Moons</TableColumnHeader>',
    '        <TableColumnHeader numeric>Distance from the Sun</TableColumnHeader>',
    '      </TableRow>',
    '    </TableHead>',
    '    <TableBody>',
    '      <TableRow v-for="planet in planets" :key="planet.name">',
    ...(settings.selectable ? ['        <TableSelectCell :row-key="planet.name" />'] : []),
    '        <TableRowHeader>{{ planet.name }}</TableRowHeader>',
    '        <TableCell>{{ planet.type }}</TableCell>',
    '        <TableCell numeric>{{ planet.moons }}</TableCell>',
    `        <TableCell numeric :sort-value="planet.distance">{{ planet.distance.toLocaleString('en') }} million km</TableCell>`,
    '      </TableRow>',
    '    </TableBody>',
    '  </Table>',
    '</template>',
  ].join('\n');
}

/** The element markup, the same in plain HTML and in Svelte and Angular templates. */
function getMarkup(settings: Settings): string {
  const hostAttributes = settings.sortable ? ' sortable' : '';
  const tableAttributes = settings.busy ? ' aria-busy="true"' : '';
  const captionAttribute = settings.hideCaption ? ' data-visually-hidden' : '';
  const selectHeader = settings.selectable
    ? ['        <th scope="col"><label><input type="checkbox"></label></th>']
    : [];
  const rows = ROWS.map((planet) => {
    const select = settings.selectable
      ? `<td><label><input type="checkbox" name="planets" value="${planet.name}"></label></td>`
      : '';
    return `      <tr>${select}<th scope="row">${planet.name}</th><td>${planet.type}</td><td data-numeric>${planet.moons}</td><td data-numeric data-sort-value="${planet.distance}">${NUMBER.format(planet.distance)} million km</td></tr>`;
  });
  return [
    `<artui-table${hostAttributes}>`,
    `  <table${tableAttributes}>`,
    `    <caption${captionAttribute}>${settings.caption}</caption>`,
    '    <thead>',
    '      <tr>',
    ...selectHeader,
    '        <th scope="col">Planet</th>',
    '        <th scope="col">Type</th>',
    '        <th scope="col" data-numeric>Moons</th>',
    '        <th scope="col" data-numeric>Distance from the Sun</th>',
    '      </tr>',
    '    </thead>',
    '    <tbody>',
    ...rows,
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

function toFileName(part: string): string {
  return part.replace(/(?<!^)([A-Z])/g, '-$1').toLowerCase();
}

function escapeHtml(text: string): string {
  return text.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;');
}
