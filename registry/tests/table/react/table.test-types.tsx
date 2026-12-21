/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile (because @ts-expect-error
 * without an error is itself an error).
 */

import type { ReactNode } from 'react';

import { Table } from '../../../components/table/react/table';

declare function translate(key: string): string;

const head = (
  <Table.Head>
    <Table.Row>
      <Table.ColumnHeader>Name</Table.ColumnHeader>
      <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
    </Table.Row>
  </Table.Head>
);

export function ValidUses(): ReactNode {
  return (
    <>
      {/* Named by a caption. */}
      <Table caption="Planets">{head}</Table>

      {/* A hidden caption, with every option. */}
      <Table
        caption="Planets"
        hideCaption
        stickyHeader
        ascendingMessage="Gesorteerd op {column}, oplopend"
        descendingMessage={translate('sorted-descending')}
        sortableDescription="Sorteerbaar"
        className="planets"
        aria-describedby="planets-note"
      >
        {head}
      </Table>

      {/* A caption with markup in it. */}
      <Table caption={<span>Planets</span>}>{head}</Table>

      {/* Named by a visible heading. */}
      <Table aria-labelledby="planets-heading">{head}</Table>

      {/* A sortable column, sorted or not. */}
      <Table.ColumnHeader sortable sortDirection="ascending" onSortChange={(direction) => direction}>
        Moons
      </Table.ColumnHeader>
      <Table.ColumnHeader sortable onSortChange={() => {}}>
        Name
      </Table.ColumnHeader>

      {/* A header whose name is visually hidden. */}
      <Table.ColumnHeader>
        <span data-visually-hidden="">Actions</span>
      </Table.ColumnHeader>

      <Table.Body>
        <Table.Row>
          <Table.RowHeader>Mars</Table.RowHeader>
          <Table.Cell numeric>2</Table.Cell>
        </Table.Row>
      </Table.Body>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a table needs a name: caption or aria-labelledby */}
      <Table>{head}</Table>

      {/* @ts-expect-error caption and aria-labelledby together: keep one */}
      <Table caption="Planets" aria-labelledby="planets-heading">{head}</Table>

      {/* @ts-expect-error an empty caption names nothing */}
      <Table caption="">{head}</Table>

      {/* @ts-expect-error aria-label is seen by nobody: use caption with hideCaption */}
      <Table aria-label="Planets">{head}</Table>

      {/* @ts-expect-error hideCaption without a caption hides nothing */}
      <Table aria-labelledby="planets-heading" hideCaption>{head}</Table>

      {/* @ts-expect-error a message without {column} does not say which column */}
      <Table caption="Planets" ascendingMessage="Sorted">{head}</Table>

      {/* @ts-expect-error a data table keeps its table role */}
      <Table caption="Planets" role="presentation">{head}</Table>

      {/* @ts-expect-error a header cell is never empty */}
      <Table.ColumnHeader />

      {/* @ts-expect-error sortDirection needs sortable */}
      <Table.ColumnHeader sortDirection="ascending">Moons</Table.ColumnHeader>

      {/* @ts-expect-error a sortable column needs onSortChange: the app sorts the rows */}
      <Table.ColumnHeader sortable>Moons</Table.ColumnHeader>

      {/* @ts-expect-error aria-sort is "ascending" or "descending" */}
      <Table.ColumnHeader sortable sortDirection="none" onSortChange={() => {}}>Moons</Table.ColumnHeader>

      {/* @ts-expect-error the component sets the scope */}
      <Table.ColumnHeader scope="row">Moons</Table.ColumnHeader>

      {/* @ts-expect-error aria-sort comes from sortDirection */}
      <Table.ColumnHeader aria-sort="ascending">Moons</Table.ColumnHeader>

      {/* @ts-expect-error a row header is never empty */}
      <Table.RowHeader />
    </>
  );
}
