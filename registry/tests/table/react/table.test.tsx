import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Table } from '../../../components/table/react/table';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { installResizeObserver, resize } from '../resize-observer';

import type { TableSort } from '../../../components/table/react/table';

interface Planet {
  name: string;
  moons: number;
}

const PLANETS: Planet[] = [
  { name: 'Mars', moons: 2 },
  { name: 'Earth', moons: 1 },
  { name: 'Jupiter', moons: 95 },
];

const MINIMAL_HEAD = (
  <Table.Head>
    <Table.Row>
      <Table.ColumnHeader>Name</Table.ColumnHeader>
    </Table.Row>
  </Table.Head>
);

function PlanetRows({ planets }: { planets: Planet[] }) {
  return (
    <Table.Body>
      {planets.length === 0 ? (
        <Table.Empty>No planets</Table.Empty>
      ) : (
        planets.map((planet) => (
          <Table.Row key={planet.name}>
            <Table.RowHeader>{planet.name}</Table.RowHeader>
            <Table.Cell numeric sortValue={planet.moons}>
              {planet.moons} moons
            </Table.Cell>
          </Table.Row>
        ))
      )}
    </Table.Body>
  );
}

/** Every column sorts; the element moves the rows. */
function SortableTable({ planets = PLANETS, onSortChange }: { planets?: Planet[]; onSortChange?: (sort: TableSort) => void }) {
  return (
    <Table caption="Planets" className="planets" sortable onSortChange={onSortChange}>
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader column="name">Name</Table.ColumnHeader>
          <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <PlanetRows planets={planets} />
    </Table>
  );
}

/** The app holds the sort and sorts its rows. */
function ControlledTable({ onSortChange }: { onSortChange?: (sort: TableSort) => void }) {
  const [sort, setSort] = useState<TableSort | null>(null);
  const factor = sort?.direction === 'descending' ? -1 : 1;
  const planets = sort ? [...PLANETS].sort((a, b) => factor * (a.moons - b.moons)) : PLANETS;

  return (
    <Table
      caption="Planets"
      sortable
      sort={sort}
      onSortChange={(next) => {
        onSortChange?.(next);
        setSort(next);
      }}
    >
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader sortable={false}>Name</Table.ColumnHeader>
          <Table.ColumnHeader numeric column="moons">
            Moons
          </Table.ColumnHeader>
        </Table.Row>
      </Table.Head>
      <PlanetRows planets={planets} />
    </Table>
  );
}

function SelectableTable({
  selectedRows,
  onSelectionChange,
}: {
  selectedRows?: string[];
  onSelectionChange?: (selected: string[]) => void;
}) {
  const head = (
    <Table.Head>
      <Table.Row>
        <Table.SelectAllHeader />
        <Table.ColumnHeader>Name</Table.ColumnHeader>
        <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
      </Table.Row>
    </Table.Head>
  );
  const body = (
    <Table.Body>
      {PLANETS.map((planet) => (
        <Table.Row key={planet.name}>
          <Table.SelectCell rowKey={planet.name} />
          <Table.RowHeader>{planet.name}</Table.RowHeader>
          <Table.Cell numeric>{planet.moons}</Table.Cell>
        </Table.Row>
      ))}
    </Table.Body>
  );
  return selectedRows ? (
    <Table caption="Planets" selectedRows={selectedRows} onSelectionChange={onSelectionChange ?? (() => {})}>
      {head}
      {body}
    </Table>
  ) : (
    <Table caption="Planets" onSelectionChange={onSelectionChange}>
      {head}
      {body}
    </Table>
  );
}

function getHost(root: ParentNode = document): HTMLElement {
  return root.querySelector('artui-table') as HTMLElement;
}

function getHeader(index: number): HTMLTableCellElement {
  return document.querySelectorAll<HTMLTableCellElement>('thead th')[index] as HTMLTableCellElement;
}

function getSortButton(index: number, root: ParentNode = document): HTMLButtonElement {
  return root.querySelectorAll<HTMLButtonElement>('thead button')[index] as HTMLButtonElement;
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
  await act(async () => {
    element.click();
    await flush();
  });
}

describe('Table', () => {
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
    it('renders a native table inside the element', () => {
      render(<SortableTable />);

      expect(document.querySelectorAll('artui-table > table')).toHaveLength(1);
    });

    it('renders the caption first in the table', () => {
      render(<SortableTable />);

      expect(document.querySelector('table')?.firstElementChild?.textContent).toBe('Planets');
    });

    it('hides the caption from sight with hideCaption', () => {
      render(
        <Table caption="Planets" hideCaption>
          {MINIMAL_HEAD}
        </Table>,
      );

      expect(document.querySelector('caption')).toHaveAttribute('data-visually-hidden');
    });

    it('renders no caption with aria-labelledby', () => {
      render(<Table aria-labelledby="planets-heading">{MINIMAL_HEAD}</Table>);

      expect(document.querySelector('caption')).toBeNull();
    });

    it('puts aria-labelledby on the table', () => {
      render(<Table aria-labelledby="planets-heading">{MINIMAL_HEAD}</Table>);

      expect(document.querySelector('table')).toHaveAttribute('aria-labelledby', 'planets-heading');
    });

    it('puts className on the table', () => {
      render(<SortableTable />);

      expect(document.querySelector('table')).toHaveClass('planets');
    });

    it('renders column headers with scope="col"', () => {
      render(<SortableTable />);

      expect(getHeader(0)).toHaveAttribute('scope', 'col');
    });

    it('renders row headers with scope="row"', () => {
      render(<SortableTable />);

      expect(document.querySelector('tbody th')).toHaveAttribute('scope', 'row');
    });

    it('marks numeric cells', () => {
      render(<SortableTable />);

      expect(document.querySelector('tbody td')).toHaveAttribute('data-numeric');
    });

    it('writes sortValue as data-sort-value', () => {
      render(<SortableTable />);

      expect(document.querySelector('tbody td')).toHaveAttribute('data-sort-value', '2');
    });

    it('marks the table busy with busy', () => {
      render(
        <Table caption="Planets" busy>
          {MINIMAL_HEAD}
        </Table>,
      );

      expect(document.querySelector('table')).toHaveAttribute('aria-busy', 'true');
    });

    it('writes sticky-header on the element', () => {
      render(
        <Table caption="Planets" stickyHeader>
          {MINIMAL_HEAD}
        </Table>,
      );

      expect(getHost()).toHaveAttribute('sticky-header');
    });

    it('writes sticky-first-column on the element', () => {
      render(
        <Table caption="Planets" stickyFirstColumn>
          {MINIMAL_HEAD}
        </Table>,
      );

      expect(getHost()).toHaveAttribute('sticky-first-column');
    });

    it('writes the announcement patterns on the element', () => {
      render(
        <Table caption="Planeten" ascendingMessage="Gesorteerd op {column}, oplopend">
          {MINIMAL_HEAD}
        </Table>,
      );

      expect(getHost()).toHaveAttribute('ascending-message', 'Gesorteerd op {column}, oplopend');
    });

    it('renders the empty state as a data-empty row', () => {
      render(<SortableTable planets={[]} />);

      expect(document.querySelector('tbody tr')).toHaveAttribute('data-empty');
    });

    it('spans the empty state across every column', async () => {
      render(<SortableTable planets={[]} />);
      await act(flush);

      expect(document.querySelector<HTMLTableCellElement>('tbody td')?.colSpan).toBe(2);
    });

    it('throws when a column header is rendered outside Table', () => {
      expect(() => render(<Table.ColumnHeader>Name</Table.ColumnHeader>)).toThrow(
        '[artui] <Table.ColumnHeader> must be rendered inside <Table>.',
      );
    });
  });

  describe('sort buttons', () => {
    it('puts a sort button in every column header of a sortable table', () => {
      render(<SortableTable />);

      expect(document.querySelectorAll('thead th > button')).toHaveLength(2);
    });

    it('keeps a column with sortable={false} without a button', () => {
      render(<ControlledTable />);

      expect(getHeader(0).querySelector('button')).toBeNull();
    });

    it('makes one column sortable with sortable on the column header', () => {
      render(
        <Table caption="Planets">
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader>Name</Table.ColumnHeader>
              <Table.ColumnHeader sortable>Moons</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(document.querySelectorAll('thead th > button')).toHaveLength(1);
    });

    it('describes a sort button as sortable', () => {
      render(<SortableTable />);

      expect(getSortButton(0)).toHaveAttribute('aria-description', 'Sortable');
    });

    it('describes a sort button with sortableDescription', () => {
      render(
        <Table caption="Planeten" sortable sortableDescription="Sorteerbaar">
          {MINIMAL_HEAD}
        </Table>,
      );

      expect(getSortButton(0)).toHaveAttribute('aria-description', 'Sorteerbaar');
    });

    it('writes column as data-column', () => {
      render(<SortableTable />);

      expect(getHeader(0)).toHaveAttribute('data-column', 'name');
    });

    it('takes data-column from the header text', () => {
      render(<SortableTable />);

      expect(getHeader(1)).toHaveAttribute('data-column', 'Moons');
    });
  });

  describe('sorting by the element', () => {
    it('leaves sorting to the element', () => {
      render(<SortableTable />);

      expect(getHost()).not.toHaveAttribute('manual-sorting');
    });

    it('sorts the rows on a press', async () => {
      render(<SortableTable />);

      await userClick(getSortButton(1));

      expect(getRowNames()).toEqual(['Earth', 'Mars', 'Jupiter']);
    });

    it('calls onSortChange with the column and direction', async () => {
      const onSortChange = vi.fn();
      render(<SortableTable onSortChange={onSortChange} />);

      await userClick(getSortButton(1));

      expect(onSortChange.mock.calls).toEqual([[{ column: 'Moons', direction: 'ascending' }]]);
    });

    it('sorts a row the app adds into place', async () => {
      const { rerender } = render(<SortableTable />);
      await userClick(getSortButton(1));

      rerender(<SortableTable planets={[...PLANETS, { name: 'Venus', moons: 0 }]} />);
      await act(flush);

      expect(getRowNames()).toEqual(['Venus', 'Earth', 'Mars', 'Jupiter']);
    });

    it('keeps the order when the app renders again', async () => {
      const { rerender } = render(<SortableTable />);
      await userClick(getSortButton(1));
      await userClick(getSortButton(1));

      rerender(<SortableTable planets={[...PLANETS]} />);
      await act(flush);

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('sorts the rows a filter brings back into place', async () => {
      const { rerender } = render(<SortableTable />);
      await userClick(getSortButton(1));
      await userClick(getSortButton(1));
      rerender(<SortableTable planets={PLANETS.filter((planet) => planet.name !== 'Mars')} />);
      await act(flush);

      rerender(<SortableTable planets={PLANETS} />);
      await act(flush);

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('leaves no row behind when the app removes every row', async () => {
      const { rerender } = render(<SortableTable />);
      await userClick(getSortButton(1));

      rerender(<SortableTable planets={[]} />);
      await act(flush);

      expect(document.querySelectorAll('tbody tr:not([data-empty])')).toHaveLength(0);
    });
  });

  describe('sorting by the app (sort and onSortChange)', () => {
    it('hands sorting to the app', () => {
      render(<ControlledTable />);

      expect(getHost()).toHaveAttribute('manual-sorting');
    });

    it('calls onSortChange with the column and direction', async () => {
      const onSortChange = vi.fn();
      render(<ControlledTable onSortChange={onSortChange} />);

      await userClick(getSortButton(0));

      expect(onSortChange.mock.calls).toEqual([[{ column: 'moons', direction: 'ascending' }]]);
    });

    it('asks for descending on the second press', async () => {
      const onSortChange = vi.fn();
      render(<ControlledTable onSortChange={onSortChange} />);
      await userClick(getSortButton(0));

      await userClick(getSortButton(0));

      expect(onSortChange.mock.calls[1]).toEqual([{ column: 'moons', direction: 'descending' }]);
    });

    it('marks the column of sort with aria-sort', async () => {
      render(<ControlledTable />);

      await userClick(getSortButton(0));

      expect(getHeader(1)).toHaveAttribute('aria-sort', 'ascending');
    });

    it('renders no aria-sort before the app sorts', () => {
      render(<ControlledTable />);

      expect(document.querySelectorAll('th[aria-sort]')).toHaveLength(0);
    });

    it('shows the rows in the order the app renders them', async () => {
      render(<ControlledTable />);
      await userClick(getSortButton(0));

      await userClick(getSortButton(0));

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('announces the order the app applied', async () => {
      render(<ControlledTable />);

      await userClick(getSortButton(0));
      await act(flush);

      expect(getHost().shadowRoot?.querySelector('[role="status"]')?.textContent).toBe('Sorted by Moons, ascending');
    });
  });

  describe('row selection', () => {
    it('names the select-all checkbox', () => {
      render(<SelectableTable />);

      expect(getSelectAll()).toHaveAttribute('aria-label', 'Select all rows');
    });

    it('labels a row checkbox "Select"', () => {
      render(<SelectableTable />);

      expect(getRowCheckbox(0)).toHaveAttribute('aria-label', 'Select');
    });

    it('names a row checkbox after its label and its row header', () => {
      render(<SelectableTable />);
      const checkbox = getRowCheckbox(0);

      expect(checkbox).toHaveAttribute('aria-labelledby', `${checkbox.id} ${document.querySelector('tbody th')?.id}`);
    });

    it('gives a row checkbox its rowKey as value', () => {
      render(<SelectableTable />);

      expect(getRowCheckbox(1)).toHaveAttribute('value', 'Earth');
    });

    it('calls onSelectionChange with the selected rows', async () => {
      const onSelectionChange = vi.fn();
      render(<SelectableTable onSelectionChange={onSelectionChange} />);

      await userClick(getRowCheckbox(1));

      expect(onSelectionChange.mock.calls).toEqual([[['Earth']]]);
    });

    it('calls onSelectionChange with every row when select-all is pressed', async () => {
      const onSelectionChange = vi.fn();
      render(<SelectableTable onSelectionChange={onSelectionChange} />);

      await userClick(getSelectAll());

      expect(onSelectionChange.mock.calls).toEqual([[['Mars', 'Earth', 'Jupiter']]]);
    });

    it('checks the rows of selectedRows', async () => {
      render(<SelectableTable selectedRows={['Jupiter']} />);
      await act(flush);

      expect(getCheckedValues()).toEqual(['Jupiter']);
    });

    it('makes select-all mixed when selectedRows holds some rows', async () => {
      render(<SelectableTable selectedRows={['Jupiter']} />);
      await act(flush);

      expect(getSelectAll().indeterminate).toBe(true);
    });

    it('clears the rows when the app clears selectedRows', async () => {
      const { rerender } = render(<SelectableTable selectedRows={['Jupiter', 'Mars']} />);
      await act(flush);

      rerender(<SelectableTable selectedRows={[]} />);
      await act(flush);

      expect(getCheckedValues()).toEqual([]);
    });

    it('reports nothing about a selectable table', async () => {
      render(<SelectableTable />);
      await act(flush);

      expect(getHost()).not.toHaveAttribute('data-artui-error');
    });

    it('reports a row checkbox in a row without a row header', async () => {
      render(
        <Table caption="Planets">
          <Table.Head>
            <Table.Row>
              <Table.SelectAllHeader />
              <Table.ColumnHeader>Name</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
          <Table.Body>
            <Table.Row>
              <Table.SelectCell rowKey="mars" />
              <Table.Cell>Mars</Table.Cell>
            </Table.Row>
          </Table.Body>
        </Table>,
      );
      await act(flush);

      expect(getHost().getAttribute('data-artui-error')).toMatch(/^The checkbox of row 1 has no name/);
    });
  });

  describe('server rendering', () => {
    it('reports nothing about the server HTML', async () => {
      const container = await renderServerHtml(<SortableTable />);

      expect(getHost(container)).not.toHaveAttribute('data-artui-error');
    });

    it('changes nothing in the server-rendered table when the element upgrades it', async () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<SortableTable />);
      const serverHtml = container.querySelector('table')?.outerHTML;

      document.body.append(container);
      await flush();

      expect(container.querySelector('table')?.outerHTML).toBe(serverHtml);
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<SortableTable />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates a selectable table without a warning', async () => {
      await hydrate(<SelectableTable selectedRows={['Mars']} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('hydrates an empty table without a warning', async () => {
      await hydrate(<SortableTable planets={[]} />);

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('hydrates without a warning when the element made the host a scroll region first', async () => {
      const ui = <SortableTable />;
      const container = await renderServerHtml(ui);
      await resize(getHost(container), 600, 300);

      await hydrate(ui, { container });

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('keeps the scroll region through hydration', async () => {
      const ui = <SortableTable />;
      const container = await renderServerHtml(ui);
      await resize(getHost(container), 600, 300);

      await hydrate(ui, { container });

      expect(getHost(container)).toHaveAttribute('role', 'region');
    });

    it('sorts after hydration', async () => {
      const { container } = await hydrate(<SortableTable />);

      await userClick(getSortButton(1, container));

      expect(getRowNames(container)).toEqual(['Earth', 'Mars', 'Jupiter']);
    });
  });
});
