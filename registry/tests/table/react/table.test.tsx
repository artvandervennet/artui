import { act, render } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Table } from '../../../components/table/react/table';
import { flush, hydrate, renderServerHtml } from '../../helpers';
import { installResizeObserver, resize } from '../resize-observer';

import type { SortDirection } from '../../../components/table/table-element';

interface Planet {
  name: string;
  moons: number;
}

const PLANETS: Planet[] = [
  { name: 'Mars', moons: 2 },
  { name: 'Earth', moons: 1 },
  { name: 'Jupiter', moons: 95 },
];

function PlanetsTable({ onSortChange }: { onSortChange?: (direction: SortDirection) => void } = {}) {
  const [direction, setDirection] = useState<SortDirection | undefined>(undefined);
  const rows = direction ? [...PLANETS].sort((a, b) => (direction === 'ascending' ? 1 : -1) * (a.moons - b.moons)) : PLANETS;

  return (
    <Table caption="Planets" className="planets">
      <Table.Head>
        <Table.Row>
          <Table.ColumnHeader>Name</Table.ColumnHeader>
          <Table.ColumnHeader
            numeric
            sortable
            sortDirection={direction}
            onSortChange={(next) => {
              onSortChange?.(next);
              setDirection(next);
            }}
          >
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
      render(<PlanetsTable />);

      expect(document.querySelectorAll('artui-table > table')).toHaveLength(1);
    });

    it('renders the caption first in the table', () => {
      render(<PlanetsTable />);

      expect(document.querySelector('table')?.firstElementChild?.textContent).toBe('Planets');
    });

    it('hides the caption from sight with hideCaption', () => {
      render(
        <Table caption="Planets" hideCaption>
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader>Name</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(document.querySelector('caption')).toHaveAttribute('data-visually-hidden');
    });

    it('renders no caption with aria-labelledby', () => {
      render(
        <Table aria-labelledby="planets-heading">
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader>Name</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(document.querySelector('caption')).toBeNull();
    });

    it('puts aria-labelledby on the table', () => {
      render(
        <Table aria-labelledby="planets-heading">
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader>Name</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(document.querySelector('table')).toHaveAttribute('aria-labelledby', 'planets-heading');
    });

    it('puts className on the table', () => {
      render(<PlanetsTable />);

      expect(document.querySelector('table')).toHaveClass('planets');
    });

    it('renders column headers with scope="col"', () => {
      render(<PlanetsTable />);

      expect(document.querySelector('thead th')).toHaveAttribute('scope', 'col');
    });

    it('renders row headers with scope="row"', () => {
      render(<PlanetsTable />);

      expect(document.querySelector('tbody th')).toHaveAttribute('scope', 'row');
    });

    it('marks numeric cells', () => {
      render(<PlanetsTable />);

      expect(document.querySelector('tbody td')).toHaveAttribute('data-numeric');
    });

    it('renders a sortable header as a button holding its text', () => {
      render(<PlanetsTable />);

      expect(getSortButton().textContent).toBe('Moons');
    });

    it('describes a sort button as sortable', () => {
      render(<PlanetsTable />);

      expect(getSortButton()).toHaveAttribute('aria-description', 'Sortable');
    });

    it('describes a sort button with sortableDescription', () => {
      render(
        <Table caption="Planeten" sortableDescription="Sorteerbaar">
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader sortable onSortChange={() => {}}>
                Naam
              </Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(getSortButton()).toHaveAttribute('aria-description', 'Sorteerbaar');
    });

    it('renders no aria-sort on a column the rows are not sorted by', () => {
      render(<PlanetsTable />);

      expect(document.querySelectorAll('th[aria-sort]')).toHaveLength(0);
    });

    it('writes the announcement patterns on the element', () => {
      render(
        <Table caption="Planeten" ascendingMessage="Gesorteerd op {column}, oplopend">
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader>Naam</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(getHost()).toHaveAttribute('ascending-message', 'Gesorteerd op {column}, oplopend');
    });

    it('writes sticky-header on the element', () => {
      render(
        <Table caption="Planets" stickyHeader>
          <Table.Head>
            <Table.Row>
              <Table.ColumnHeader>Name</Table.ColumnHeader>
            </Table.Row>
          </Table.Head>
        </Table>,
      );

      expect(getHost()).toHaveAttribute('sticky-header');
    });

    it('throws when a column header is rendered outside Table', () => {
      expect(() => render(<Table.ColumnHeader>Name</Table.ColumnHeader>)).toThrow(
        '[artui] <Table.ColumnHeader> must be rendered inside <Table>.',
      );
    });
  });

  describe('sorting', () => {
    it('asks for ascending on the first press', async () => {
      const onSortChange = vi.fn();
      render(<PlanetsTable onSortChange={onSortChange} />);

      await userClick(getSortButton());

      expect(onSortChange.mock.calls).toEqual([['ascending']]);
    });

    it('asks for descending on the second press', async () => {
      const onSortChange = vi.fn();
      render(<PlanetsTable onSortChange={onSortChange} />);
      await userClick(getSortButton());

      await userClick(getSortButton());

      expect(onSortChange.mock.calls).toEqual([['ascending'], ['descending']]);
    });

    it('marks the sorted column with aria-sort', async () => {
      render(<PlanetsTable />);

      await userClick(getSortButton());

      expect(getSortButton().parentElement).toHaveAttribute('aria-sort', 'ascending');
    });

    it('shows the rows in the order the app renders them', async () => {
      render(<PlanetsTable />);
      await userClick(getSortButton());

      await userClick(getSortButton());

      expect(getRowNames()).toEqual(['Jupiter', 'Mars', 'Earth']);
    });

    it('announces the order the app applied', async () => {
      render(<PlanetsTable />);

      await userClick(getSortButton());
      await act(flush);

      expect(getHost().shadowRoot?.querySelector('[role="status"]')?.textContent).toBe('Sorted by Moons, ascending');
    });
  });

  describe('server rendering', () => {
    it('reports nothing about the server HTML', async () => {
      const container = await renderServerHtml(<PlanetsTable />);

      expect(getHost(container)).not.toHaveAttribute('data-artui-error');
    });

    it('changes nothing in the server-rendered table when the element upgrades it', async () => {
      const container = document.createElement('div');
      container.innerHTML = renderToString(<PlanetsTable />);
      const serverHtml = container.querySelector('table')?.outerHTML;

      document.body.append(container);
      await flush();

      expect(container.querySelector('table')?.outerHTML).toBe(serverHtml);
    });

    it('hydrates without a recoverable error', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<PlanetsTable />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates without a warning when the element made the host a scroll region first', async () => {
      const ui = <PlanetsTable />;
      const container = await renderServerHtml(ui);
      await resize(getHost(container), 600, 300);

      await hydrate(ui, { container });

      expect(errorSpy).not.toHaveBeenCalled();
    });

    it('keeps the scroll region through hydration', async () => {
      const ui = <PlanetsTable />;
      const container = await renderServerHtml(ui);
      await resize(getHost(container), 600, 300);

      await hydrate(ui, { container });

      expect(getHost(container)).toHaveAttribute('role', 'region');
    });

    it('calls onSortChange after hydration', async () => {
      const onSortChange = vi.fn();
      await hydrate(<PlanetsTable onSortChange={onSortChange} />);

      await userClick(getSortButton());

      expect(onSortChange.mock.calls).toEqual([['ascending']]);
    });
  });
});
