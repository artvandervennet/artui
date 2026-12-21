import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, ref } from 'vue';

import Table from '../../../components/table/vue/table.vue';
import TableBody from '../../../components/table/vue/table-body.vue';
import TableCell from '../../../components/table/vue/table-cell.vue';
import TableColumnHeader from '../../../components/table/vue/table-column-header.vue';
import TableEmpty from '../../../components/table/vue/table-empty.vue';
import TableHead from '../../../components/table/vue/table-head.vue';
import TableRow from '../../../components/table/vue/table-row.vue';
import TableRowHeader from '../../../components/table/vue/table-row-header.vue';
import TableSelectAllHeader from '../../../components/table/vue/table-select-all-header.vue';
import TableSelectCell from '../../../components/table/vue/table-select-cell.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';
import { installResizeObserver, resize } from '../resize-observer';

import type { Ref } from 'vue';
import type { TableSort } from '../../../components/table/vue/table.vue';

interface Planet {
  name: string;
  moons: number;
}

const PLANETS: Planet[] = [
  { name: 'Mars', moons: 2 },
  { name: 'Earth', moons: 1 },
  { name: 'Jupiter', moons: 95 },
];

function planetRows(planets: Planet[]) {
  return h(TableBody, () =>
    planets.length === 0
      ? h(TableEmpty, () => 'No planets')
      : planets.map((planet) =>
          h(TableRow, { key: planet.name }, () => [
            h(TableRowHeader, () => planet.name),
            h(TableCell, { numeric: true, sortValue: planet.moons }, () => `${planet.moons} moons`),
          ]),
        ),
  );
}

/** Every column sorts; the element moves the rows. */
function sortableTable(
  { planets = ref(PLANETS), onSortChange, tableProps = {} }: { planets?: Ref<Planet[]>; onSortChange?: (sort: TableSort) => void; tableProps?: Record<string, unknown> } = {},
) {
  return () =>
    h(Table, { caption: 'Planets', sortable: true, onSortChange, ...tableProps } as never, () => [
      h(TableHead, () =>
        h(TableRow, () => [
          h(TableColumnHeader, { column: 'name' }, () => 'Name'),
          h(TableColumnHeader, { numeric: true }, () => 'Moons'),
        ]),
      ),
      planetRows(planets.value),
    ]);
}

/** The app holds the sort and sorts its rows. */
function controlledTable(onSortChange: (sort: TableSort) => void = () => {}) {
  const sort = ref<TableSort | null>(null);
  return () => {
    const factor = sort.value?.direction === 'descending' ? -1 : 1;
    const planets = sort.value ? [...PLANETS].sort((a, b) => factor * (a.moons - b.moons)) : PLANETS;
    return h(
      Table,
      {
        caption: 'Planets',
        sortable: true,
        sort: sort.value,
        onSortChange: (next: TableSort) => {
          onSortChange(next);
          sort.value = next;
        },
      },
      () => [
        h(TableHead, () =>
          h(TableRow, () => [
            h(TableColumnHeader, { sortable: false }, () => 'Name'),
            h(TableColumnHeader, { numeric: true, column: 'moons' }, () => 'Moons'),
          ]),
        ),
        planetRows(planets),
      ],
    );
  };
}

function selectableTable({ selectedRows, onSelectionChange }: { selectedRows?: Ref<string[]>; onSelectionChange?: (selected: string[]) => void } = {}) {
  return () =>
    h(Table, { caption: 'Planets', selectedRows: selectedRows?.value, onSelectionChange } as never, () => [
      h(TableHead, () =>
        h(TableRow, () => [h(TableSelectAllHeader), h(TableColumnHeader, () => 'Name'), h(TableColumnHeader, { numeric: true }, () => 'Moons')]),
      ),
      h(TableBody, () =>
        PLANETS.map((planet) =>
          h(TableRow, { key: planet.name }, () => [
            h(TableSelectCell, { rowKey: planet.name }),
            h(TableRowHeader, () => planet.name),
            h(TableCell, { numeric: true }, () => String(planet.moons)),
          ]),
        ),
      ),
    ]);
}

function getHost(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-table') as HTMLElement;
}

function getHeader(index: number): HTMLTableCellElement {
  return document.querySelectorAll<HTMLTableCellElement>('thead th')[index] as HTMLTableCellElement;
}

function getSortButton(index: number): HTMLButtonElement {
  return document.querySelectorAll<HTMLButtonElement>('thead button')[index] as HTMLButtonElement;
}

function getRowNames(root: ParentNode = document): string[] {
  return Array.from(root.querySelectorAll('tbody th'), (cell) => cell.textContent ?? '');
}

function getSelectAll(): HTMLInputElement {
  return document.querySelector('thead input') as HTMLInputElement;
}

function getRowCheckbox(index: number): HTMLInputElement {
  return document.querySelectorAll<HTMLInputElement>('tbody input')[index] as HTMLInputElement;
}

function getCheckedValues(): string[] {
  return Array.from(document.querySelectorAll<HTMLInputElement>('tbody input:checked'), (input) => input.value);
}

async function userClick(element: HTMLElement): Promise<void> {
  element.click();
  await flush();
}

describe('Table (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    installResizeObserver();
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    vi.unstubAllGlobals();
    document.body.innerHTML = '';
  });

  describe('markup', () => {
    it('renders a native table inside the element', async () => {
      await mountVue(sortableTable());

      expect(document.querySelectorAll('artui-table > table')).toHaveLength(1);
    });

    it('renders the caption first in the table', async () => {
      await mountVue(sortableTable());

      expect(document.querySelector('table')?.firstElementChild?.textContent).toBe('Planets');
    });

    it('hides the caption from sight with hideCaption', async () => {
      await mountVue(sortableTable({ tableProps: { hideCaption: true } }));

      expect(document.querySelector('caption')).toHaveAttribute('data-visually-hidden');
    });

    it('puts aria-labelledby on the table', async () => {
      await mountVue(sortableTable({ tableProps: { caption: undefined, 'aria-labelledby': 'planets-heading' } }));

      expect(document.querySelector('table')).toHaveAttribute('aria-labelledby', 'planets-heading');
    });

    it('renders no caption with aria-labelledby', async () => {
      await mountVue(sortableTable({ tableProps: { caption: undefined, 'aria-labelledby': 'planets-heading' } }));

      expect(document.querySelector('caption')).toBeNull();
    });

    it('puts class on the table', async () => {
      await mountVue(sortableTable({ tableProps: { class: 'planets' } }));

      expect(document.querySelector('table')).toHaveClass('planets');
    });

    it('renders column headers with scope="col"', async () => {
      await mountVue(sortableTable());

      expect(getHeader(0)).toHaveAttribute('scope', 'col');
    });

    it('renders row headers with scope="row"', async () => {
      await mountVue(sortableTable());

      expect(document.querySelector('tbody th')).toHaveAttribute('scope', 'row');
    });

    it('marks numeric cells', async () => {
      await mountVue(sortableTable());

      expect(document.querySelector('tbody td')).toHaveAttribute('data-numeric');
    });

    it('writes sort-value as data-sort-value', async () => {
      await mountVue(sortableTable());

      expect(document.querySelector('tbody td')).toHaveAttribute('data-sort-value', '2');
    });

    it('marks the table busy with busy', async () => {
      await mountVue(sortableTable({ tableProps: { busy: true } }));

      expect(document.querySelector('table')).toHaveAttribute('aria-busy', 'true');
    });

    it('writes sticky-header on the element', async () => {
      await mountVue(sortableTable({ tableProps: { stickyHeader: true } }));

      expect(getHost()).toHaveAttribute('sticky-header');
    });

    it('writes sticky-first-column on the element', async () => {
      await mountVue(sortableTable({ tableProps: { stickyFirstColumn: true } }));

      expect(getHost()).toHaveAttribute('sticky-first-column');
    });

    it('writes the announcement patterns on the element', async () => {
      await mountVue(sortableTable({ tableProps: { descendingMessage: 'Gesorteerd op {column}, aflopend' } }));

      expect(getHost()).toHaveAttribute('descending-message', 'Gesorteerd op {column}, aflopend');
    });

    it('renders the empty state as a data-empty row', async () => {
      await mountVue(sortableTable({ planets: ref([]) }));

      expect(document.querySelector('tbody tr')).toHaveAttribute('data-empty');
    });

    it('reports nothing about its markup', async () => {
      await mountVue(sortableTable());

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('sort buttons', () => {
    it('puts a sort button in every column header of a sortable table', async () => {
      await mountVue(sortableTable());

      expect(document.querySelectorAll('thead th > button')).toHaveLength(2);
    });

    it('keeps a column with sortable false without a button', async () => {
      await mountVue(controlledTable());

      expect(getHeader(0).querySelector('button')).toBeNull();
    });

    it('describes a sort button as sortable', async () => {
      await mountVue(sortableTable());

      expect(getSortButton(0)).toHaveAttribute('aria-description', 'Sortable');
    });

    it('describes a sort button with sortableDescription', async () => {
      await mountVue(sortableTable({ tableProps: { sortableDescription: 'Sorteerbaar' } }));

      expect(getSortButton(0)).toHaveAttribute('aria-description', 'Sorteerbaar');
    });

    it('writes column as data-column', async () => {
      await mountVue(sortableTable());

      expect(getHeader(0)).toHaveAttribute('data-column', 'name');
    });

    it('takes data-column from the header text', async () => {
      await mountVue(sortableTable());

      expect(getHeader(1)).toHaveAttribute('data-column', 'Moons');
    });
  });

  describe('sorting by the element', () => {
    it('sorts the rows on a press', async () => {
      await mountVue(sortableTable());

      await userClick(getSortButton(1));

      expect(getRowNames()).toEqual(['Earth', 'Mars', 'Jupiter']);
    });

    it('calls onSortChange with the column and direction', async () => {
      const onSortChange = vi.fn();
      await mountVue(sortableTable({ onSortChange }));

      await userClick(getSortButton(1));

      expect(onSortChange.mock.calls).toEqual([[{ column: 'Moons', direction: 'ascending' }]]);
    });

    it('sorts a row the app adds into place', async () => {
      const planets = ref(PLANETS);
      await mountVue(sortableTable({ planets }));
      await userClick(getSortButton(1));

      planets.value = [...PLANETS, { name: 'Venus', moons: 0 }];
      await flush();

      expect(getRowNames()).toEqual(['Venus', 'Earth', 'Mars', 'Jupiter']);
    });

    it('sorts the rows a filter brings back into place', async () => {
      const planets = ref(PLANETS);
      await mountVue(sortableTable({ planets }));
      await userClick(getSortButton(1));
      await userClick(getSortButton(1));
      planets.value = PLANETS.filter((planet) => planet.name !== 'Mars');
      await flush();

      planets.value = PLANETS;
      await flush();

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('leaves no row behind when the app removes every row', async () => {
      const planets = ref(PLANETS);
      await mountVue(sortableTable({ planets }));
      await userClick(getSortButton(1));

      planets.value = [];
      await flush();

      expect(document.querySelectorAll('tbody tr:not([data-empty])')).toHaveLength(0);
    });
  });

  describe('sorting by the app (sort and @sort-change)', () => {
    it('hands sorting to the app', async () => {
      await mountVue(controlledTable());

      expect(getHost()).toHaveAttribute('manual-sorting');
    });

    it('calls onSortChange with the column and direction', async () => {
      const onSortChange = vi.fn();
      await mountVue(controlledTable(onSortChange));

      await userClick(getSortButton(0));

      expect(onSortChange.mock.calls).toEqual([[{ column: 'moons', direction: 'ascending' }]]);
    });

    it('marks the column of sort with aria-sort', async () => {
      await mountVue(controlledTable());

      await userClick(getSortButton(0));

      expect(getHeader(1)).toHaveAttribute('aria-sort', 'ascending');
    });

    it('shows the rows in the order the app renders them', async () => {
      await mountVue(controlledTable());
      await userClick(getSortButton(0));

      await userClick(getSortButton(0));

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('announces the order the app applied', async () => {
      await mountVue(controlledTable());

      await userClick(getSortButton(0));
      await flush();

      expect(getHost().shadowRoot?.querySelector('[role="status"]')?.textContent).toBe('Sorted by Moons, ascending');
    });
  });

  describe('row selection', () => {
    it('names the select-all checkbox', async () => {
      await mountVue(selectableTable());

      expect(getSelectAll()).toHaveAttribute('aria-label', 'Select all rows');
    });

    it('names a row checkbox after its label and its row header', async () => {
      await mountVue(selectableTable());
      const checkbox = getRowCheckbox(0);

      expect(checkbox).toHaveAttribute('aria-labelledby', `${checkbox.id} ${document.querySelector('tbody th')?.id}`);
    });

    it('gives a row checkbox its row-key as value', async () => {
      await mountVue(selectableTable());

      expect(getRowCheckbox(1)).toHaveAttribute('value', 'Earth');
    });

    it('calls onSelectionChange with every row when select-all is pressed', async () => {
      const onSelectionChange = vi.fn();
      await mountVue(selectableTable({ onSelectionChange }));

      await userClick(getSelectAll());

      expect(onSelectionChange.mock.calls).toEqual([[['Mars', 'Earth', 'Jupiter']]]);
    });

    it('checks the rows of selectedRows', async () => {
      await mountVue(selectableTable({ selectedRows: ref(['Jupiter']), onSelectionChange: () => {} }));
      await flush();

      expect(getCheckedValues()).toEqual(['Jupiter']);
    });

    it('clears the rows when the app clears selectedRows', async () => {
      const selectedRows = ref(['Jupiter', 'Mars']);
      await mountVue(selectableTable({ selectedRows, onSelectionChange: () => {} }));

      selectedRows.value = [];
      await flush();

      expect(getCheckedValues()).toEqual([]);
    });

    it('reports nothing about a selectable table', async () => {
      await mountVue(selectableTable());

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('server rendering', () => {
    it('changes nothing in the server-rendered table when the element upgrades it', async () => {
      const container = document.createElement('div');
      container.innerHTML = await renderVueToString(sortableTable());
      const serverHtml = container.querySelector('table')?.outerHTML;

      document.body.append(container);
      await flush();

      expect(container.querySelector('table')?.outerHTML).toBe(serverHtml);
    });

    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(sortableTable());

      expect(warnings).toEqual([]);
    });

    it('hydrates a selectable table without a warning', async () => {
      const { warnings } = await hydrateVue(selectableTable({ selectedRows: ref(['Mars']), onSelectionChange: () => {} }));

      expect(warnings).toEqual([]);
    });

    it('hydrates an empty table without a warning', async () => {
      const { warnings } = await hydrateVue(sortableTable({ planets: ref([]) }));

      expect(warnings).toEqual([]);
    });

    it('hydrates without a warning when the element made the host a scroll region first', async () => {
      const component = sortableTable();
      const container = document.createElement('div');
      container.innerHTML = await renderVueToString(component);
      document.body.append(container);
      await flush();
      await resize(getHost(container), 600, 300);
      const warnings: string[] = [];
      const app = createSSRApp(component);
      app.config.warnHandler = (message) => {
        warnings.push(message);
      };

      app.mount(container);
      await flush();
      app.unmount();

      expect(warnings).toEqual([]);
    });

    it('sorts after hydration', async () => {
      await hydrateVue(sortableTable());

      await userClick(getSortButton(1));

      expect(getRowNames()).toEqual(['Earth', 'Mars', 'Jupiter']);
    });
  });
});
