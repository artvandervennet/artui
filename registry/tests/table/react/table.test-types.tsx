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

      {/* Every column sortable, sorted by the element, with a listener. */}
      <Table caption="Planets" sortable onSortChange={(sort) => sort.column}>
        {head}
      </Table>

      {/* Sorted by the app: before its first sort, and after. */}
      <Table caption="Planets" sortable sort={null} onSortChange={() => {}}>
        {head}
      </Table>
      <Table caption="Planets" sortable sort={{ column: 'moons', direction: 'descending' }} onSortChange={() => {}}>
        {head}
      </Table>

      {/* One column sortable, one kept plain, one with a key. */}
      <Table.ColumnHeader sortable>Moons</Table.ColumnHeader>
      <Table.ColumnHeader sortable={false}>Notes</Table.ColumnHeader>
      <Table.ColumnHeader column="moons">
        <abbr title="Number of moons">Moons</abbr>
      </Table.ColumnHeader>

      {/* Selection: controlled, or only listened to, with its labels. */}
      <Table caption="Planets" selectedRows={['mars']} onSelectionChange={(selected) => selected.length}>
        {head}
      </Table>
      <Table caption="Planets" onSelectionChange={() => {}} selectAllLabel="Alles selecteren" selectRowLabel="Selecteer">
        {head}
      </Table>
      <Table.SelectAllHeader />
      <Table.SelectCell rowKey="mars" />
      <Table.SelectCell rowKey={4} />

      {/* Loading, the empty state and a sticky first column. */}
      <Table caption="Planets" busy stickyFirstColumn>
        <Table.Body>
          <Table.Empty>No planets match</Table.Empty>
        </Table.Body>
      </Table>

      {/* A header whose name is visually hidden. */}
      <Table.ColumnHeader>
        <span data-visually-hidden="">Actions</span>
      </Table.ColumnHeader>

      <Table.Body>
        <Table.Row>
          <Table.RowHeader>Mars</Table.RowHeader>
          <Table.Cell numeric sortValue={1200}>
            € 1.200
          </Table.Cell>
          <Table.Cell sortValue="2024-03-01">1 March</Table.Cell>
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

      {/* @ts-expect-error a sort the app holds needs onSortChange: the app sorts the rows */}
      <Table caption="Planets" sortable sort={null}>{head}</Table>

      {/* @ts-expect-error aria-sort is "ascending" or "descending" */}
      <Table caption="Planets" sort={{ column: 'moons', direction: 'none' }} onSortChange={() => {}}>{head}</Table>

      {/* @ts-expect-error a selection the app holds needs onSelectionChange */}
      <Table caption="Planets" selectedRows={['mars']}>{head}</Table>

      {/* @ts-expect-error a row checkbox needs its row's key */}
      <Table.SelectCell />

      {/* @ts-expect-error the select-all header holds only its checkbox */}
      <Table.SelectAllHeader>Select</Table.SelectAllHeader>

      {/* @ts-expect-error the empty state says why there are no rows */}
      <Table.Empty />

      {/* @ts-expect-error aria-busy comes from busy */}
      <Table caption="Planets" aria-busy>{head}</Table>

      {/* @ts-expect-error the row checkbox is named by the row header's id */}
      <Table.RowHeader id="mars">Mars</Table.RowHeader>

      {/* @ts-expect-error the component sets the scope */}
      <Table.ColumnHeader scope="row">Moons</Table.ColumnHeader>

      {/* @ts-expect-error aria-sort comes from the table's sort */}
      <Table.ColumnHeader aria-sort="ascending">Moons</Table.ColumnHeader>

      {/* @ts-expect-error a row header is never empty */}
      <Table.RowHeader />
    </>
  );
}
