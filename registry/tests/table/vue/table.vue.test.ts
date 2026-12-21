import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSSRApp, h, ref } from 'vue';

import Table from '../../../components/table/vue/table.vue';
import TableBody from '../../../components/table/vue/table-body.vue';
import TableCell from '../../../components/table/vue/table-cell.vue';
import TableColumnHeader from '../../../components/table/vue/table-column-header.vue';
import TableHead from '../../../components/table/vue/table-head.vue';
import TableRow from '../../../components/table/vue/table-row.vue';
import TableRowHeader from '../../../components/table/vue/table-row-header.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue, renderVueToString } from '../../vue-helpers';
import { installResizeObserver, resize } from '../resize-observer';

import type { SortDirection } from '../../../components/table/table-element';

const PLANETS = [
  { name: 'Mars', moons: 2 },
  { name: 'Earth', moons: 1 },
  { name: 'Jupiter', moons: 95 },
];

function planetsTable(onSortChange: (direction: SortDirection) => void = () => {}, tableProps: Record<string, unknown> = { caption: 'Planets' }) {
  const direction = ref<SortDirection | undefined>(undefined);
  return () => {
    const factor = direction.value === 'descending' ? -1 : 1;
    const rows = direction.value ? [...PLANETS].sort((a, b) => factor * (a.moons - b.moons)) : PLANETS;
    return h(Table, tableProps as never, () => [
      h(TableHead, () =>
        h(TableRow, () => [
          h(TableColumnHeader, () => 'Name'),
          h(
            TableColumnHeader,
            {
              numeric: true,
              sortable: true,
              sortDirection: direction.value,
              onSortChange: (next: SortDirection) => {
                onSortChange(next);
                direction.value = next;
              },
            },
            () => 'Moons',
          ),
        ]),
      ),
      h(TableBody, () =>
        rows.map((planet) =>
          h(TableRow, { key: planet.name }, () => [
            h(TableRowHeader, () => planet.name),
            h(TableCell, { numeric: true }, () => String(planet.moons)),
          ]),
        ),
      ),
    ]);
  };
}

function getHost(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-table') as HTMLElement;
}

function getSortButton(root: ParentNode = document): HTMLButtonElement {
  return root.querySelector('thead button') as HTMLButtonElement;
}

function getRowNames(root: ParentNode = document): string[] {
  return Array.from(root.querySelectorAll('tbody th'), (cell) => cell.textContent ?? '');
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
      await mountVue(planetsTable());

      expect(document.querySelectorAll('artui-table > table')).toHaveLength(1);
    });

    it('renders the caption first in the table', async () => {
      await mountVue(planetsTable());

      expect(document.querySelector('table')?.firstElementChild?.textContent).toBe('Planets');
    });

    it('hides the caption from sight with hideCaption', async () => {
      await mountVue(planetsTable(undefined, { caption: 'Planets', hideCaption: true }));

      expect(document.querySelector('caption')).toHaveAttribute('data-visually-hidden');
    });

    it('puts aria-labelledby on the table', async () => {
      await mountVue(planetsTable(undefined, { 'aria-labelledby': 'planets-heading' }));

      expect(document.querySelector('table')).toHaveAttribute('aria-labelledby', 'planets-heading');
    });

    it('renders no caption with aria-labelledby', async () => {
      await mountVue(planetsTable(undefined, { 'aria-labelledby': 'planets-heading' }));

      expect(document.querySelector('caption')).toBeNull();
    });

    it('puts class on the table', async () => {
      await mountVue(planetsTable(undefined, { caption: 'Planets', class: 'planets' }));

      expect(document.querySelector('table')).toHaveClass('planets');
    });

    it('renders column headers with scope="col"', async () => {
      await mountVue(planetsTable());

      expect(document.querySelector('thead th')).toHaveAttribute('scope', 'col');
    });

    it('renders row headers with scope="row"', async () => {
      await mountVue(planetsTable());

      expect(document.querySelector('tbody th')).toHaveAttribute('scope', 'row');
    });

    it('marks numeric cells', async () => {
      await mountVue(planetsTable());

      expect(document.querySelector('tbody td')).toHaveAttribute('data-numeric');
    });

    it('describes a sort button as sortable', async () => {
      await mountVue(planetsTable());

      expect(getSortButton()).toHaveAttribute('aria-description', 'Sortable');
    });

    it('describes a sort button with sortableDescription', async () => {
      await mountVue(planetsTable(undefined, { caption: 'Planeten', sortableDescription: 'Sorteerbaar' }));

      expect(getSortButton()).toHaveAttribute('aria-description', 'Sorteerbaar');
    });

    it('writes the announcement patterns on the element', async () => {
      await mountVue(planetsTable(undefined, { caption: 'Planeten', descendingMessage: 'Gesorteerd op {column}, aflopend' }));

      expect(getHost()).toHaveAttribute('descending-message', 'Gesorteerd op {column}, aflopend');
    });

    it('writes sticky-header on the element', async () => {
      await mountVue(planetsTable(undefined, { caption: 'Planets', stickyHeader: true }));

      expect(getHost()).toHaveAttribute('sticky-header');
    });

    it('reports nothing about its markup', async () => {
      await mountVue(planetsTable());

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });
  });

  describe('sorting', () => {
    it('asks for ascending on the first press', async () => {
      const onSortChange = vi.fn();
      await mountVue(planetsTable(onSortChange));

      await userClick(getSortButton());

      expect(onSortChange.mock.calls).toEqual([['ascending']]);
    });

    it('asks for descending on the second press', async () => {
      const onSortChange = vi.fn();
      await mountVue(planetsTable(onSortChange));
      await userClick(getSortButton());

      await userClick(getSortButton());

      expect(onSortChange.mock.calls).toEqual([['ascending'], ['descending']]);
    });

    it('marks the sorted column with aria-sort', async () => {
      await mountVue(planetsTable());

      await userClick(getSortButton());

      expect(getSortButton().parentElement).toHaveAttribute('aria-sort', 'ascending');
    });

    it('shows the rows in the order the app renders them', async () => {
      await mountVue(planetsTable());
      await userClick(getSortButton());

      await userClick(getSortButton());

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('announces the order the app applied', async () => {
      await mountVue(planetsTable());

      await userClick(getSortButton());
      await flush();

      expect(getHost().shadowRoot?.querySelector('[role="status"]')?.textContent).toBe('Sorted by Moons, ascending');
    });
  });

  describe('server rendering', () => {
    it('changes nothing in the server-rendered table when the element upgrades it', async () => {
      const container = document.createElement('div');
      container.innerHTML = await renderVueToString(planetsTable());
      const serverHtml = container.querySelector('table')?.outerHTML;

      document.body.append(container);
      await flush();

      expect(container.querySelector('table')?.outerHTML).toBe(serverHtml);
    });

    it('hydrates without a warning', async () => {
      const { warnings } = await hydrateVue(planetsTable());

      expect(warnings).toEqual([]);
    });

    it('hydrates without a warning when the element made the host a scroll region first', async () => {
      const component = planetsTable();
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

    it('calls onSortChange after hydration', async () => {
      const onSortChange = vi.fn();
      await hydrateVue(planetsTable(onSortChange));

      await userClick(getSortButton());

      expect(onSortChange.mock.calls).toEqual([['ascending']]);
    });
  });
});
