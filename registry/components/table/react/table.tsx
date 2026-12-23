import { createContext, createElement, useContext, useId, useLayoutEffect, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';
import {
  ArtuiTableElement,
  DEFAULT_SELECT_ALL_LABEL,
  DEFAULT_SELECT_ROW_LABEL,
  DEFAULT_SORTABLE_DESCRIPTION,
} from '../table-element';

import type {
  HTMLAttributes,
  ReactElement,
  ReactNode,
  Ref,
  TableHTMLAttributes,
  TdHTMLAttributes,
  ThHTMLAttributes,
} from 'react';
import type { AccessibleText } from '../../../lib/a11y-types';
import type { SortDirection, TableSelectionChangeDetail, TableSortChangeDetail } from '../table-element';

/** A message with `{column}` in it. A string from a translation function passes; a literal without `{column}` does not. */
export type SortPattern<P extends string> = string extends P
  ? string
  : P extends `${string}{column}${string}`
    ? P
    : never;

/** The column the rows are sorted by, as its `column` key, and the order. */
export interface TableSort {
  column: string;
  direction: SortDirection;
}

// Exactly one name: a caption, which may be visually hidden, or a visible
// heading elsewhere on the page.
type TableNameProps<C extends string> =
  | {
      /** The table's name, rendered as its `<caption>`. */
      caption: AccessibleText<C> | ReactElement;
      /** Hides the caption from sight; screen readers still read it. */
      hideCaption?: boolean;
      'aria-labelledby'?: never;
    }
  | {
      caption?: never;
      hideCaption?: never;
      /** Id of the visible heading that names the table. */
      'aria-labelledby': string;
    };

// Without sort the element sorts the rows it holds; with sort the app does,
// so it must hear about each press.
type TableSortProps =
  | {
      /** The order your app shows the rows in; null before it sorts. Sort the rows yourself, for paged or server data. */
      sort: TableSort | null;
      /** Runs with the order the user asks for: sort the rows and pass it back as sort. */
      onSortChange: (sort: TableSort) => void;
    }
  | {
      sort?: never;
      /** Runs after the table sorted its rows. */
      onSortChange?: (sort: TableSort) => void;
    };

type TableSelectionProps =
  | {
      /** The rowKeys of the selected rows. */
      selectedRows: readonly string[];
      /** Runs with the rowKeys the user selected: pass them back as selectedRows. */
      onSelectionChange: (selected: string[]) => void;
    }
  | {
      selectedRows?: never;
      /** Runs with the rowKeys of the selected rows after each change. */
      onSelectionChange?: (selected: string[]) => void;
    };

type TableOwnProps<A extends string, D extends string> = {
  /** One Table.Head, then one or more Table.Body. */
  children: ReactNode;
  /** Makes every column sortable; a ColumnHeader with sortable={false} stays plain. */
  sortable?: boolean;
  /** Keeps the header in view while the rows scroll; the table then scrolls within a set height. */
  stickyHeader?: boolean;
  /** Keeps the first column in view while the table scrolls sideways. */
  stickyFirstColumn?: boolean;
  /** Marks the table busy while new rows load; the rows dim and keep their place. */
  busy?: boolean;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, ascending". */
  ascendingMessage?: SortPattern<A>;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, descending". */
  descendingMessage?: SortPattern<D>;
  /** What screen readers add to each sort button. Default "Sortable". */
  sortableDescription?: AccessibleText;
  /** Name of the select-all checkbox. Default "Select all rows". */
  selectAllLabel?: AccessibleText;
  /** Said before the row header to name a row checkbox, as in "Select Mars". Default "Select". */
  selectRowLabel?: AccessibleText;
  ref?: Ref<HTMLTableElement>;
  /** Nobody sees aria-label: pass caption (hideCaption hides it) or aria-labelledby. */
  'aria-label'?: never;
  /** Comes from busy. */
  'aria-busy'?: never;
  /** A data table keeps its table role. */
  role?: never;
};

export type TableProps<C extends string = string, A extends string = string, D extends string = string> =
  TableNameProps<C> &
    TableSortProps &
    TableSelectionProps &
    TableOwnProps<A, D> &
    Omit<
      TableHTMLAttributes<HTMLTableElement>,
      keyof TableOwnProps<A, D> | 'aria-labelledby' | 'summary' | 'onSortChange' | 'onSelectionChange'
    >;

export type TableSectionProps = HTMLAttributes<HTMLTableSectionElement> & { children: ReactNode };

export type TableRowProps = HTMLAttributes<HTMLTableRowElement> & { children: ReactNode };

/** Header text: required, so a header cell is never empty. Wrap it in `<span data-visually-hidden>` to hide it. */
export type TableHeaderContent = Exclude<ReactNode, null | undefined | boolean>;

type ColumnHeaderOwnProps = {
  children: TableHeaderContent;
  /** Aligns the column's numbers on their last digit. Set it on the column's cells too. */
  numeric?: boolean;
  /** Makes this column sortable, or with false keeps it plain in a sortable Table. */
  sortable?: boolean;
  /** The column's key in onSortChange and sort. Default: the header text; pass it when the header is not plain text. */
  column?: string;
  /** The component sets the scope. */
  scope?: never;
  /** Comes from the table's sort. */
  'aria-sort'?: never;
};

export type TableColumnHeaderProps = ColumnHeaderOwnProps &
  Omit<ThHTMLAttributes<HTMLTableCellElement>, keyof ColumnHeaderOwnProps>;

type CellOwnProps = {
  /** Aligns a number on its last digit, as its column header does with numeric. */
  numeric?: boolean;
  /** The value the table sorts by when the text is formatted, such as 1200 for "€ 1.200". */
  sortValue?: string | number;
};

export type TableRowHeaderProps = CellOwnProps & {
  children: TableHeaderContent;
  /** The component sets the scope. */
  scope?: never;
  /** The component sets the id: the row's checkbox is named by it. */
  id?: never;
} & Omit<ThHTMLAttributes<HTMLTableCellElement>, keyof CellOwnProps | 'children' | 'scope' | 'id'>;

export type TableCellProps = CellOwnProps & Omit<TdHTMLAttributes<HTMLTableCellElement>, keyof CellOwnProps>;

export type TableSelectAllHeaderProps = Omit<ThHTMLAttributes<HTMLTableCellElement>, 'children' | 'scope'>;

export type TableSelectCellProps = {
  /** The row's key: the value of its checkbox and what selectedRows holds. */
  rowKey: string | number;
} & Omit<TdHTMLAttributes<HTMLTableCellElement>, 'children'>;

export type TableEmptyProps = {
  /** What to say when there are no rows, such as "No planets match" or "Loading planets…". */
  children: TableHeaderContent;
} & Omit<HTMLAttributes<HTMLTableRowElement>, 'children'>;

interface TableContextValue {
  sortableDescription: string;
  isSortable: boolean;
  /** undefined while the element sorts; the app's sort, or null, once the app does. */
  sort: TableSort | null | undefined;
  selectedRows: readonly string[] | undefined;
  selectAllLabel: string;
  selectRowLabel: string;
}

const TableContext = createContext<TableContextValue | null>(null);

/** The id of the row's header, which names the row's checkbox. */
const RowContext = createContext<string | null>(null);

/**
 * React layer for `<artui-table>`. It renders a native `<table>` with its
 * caption, sections and header cells, `scope` included, so the server HTML is
 * the finished table. The types require a name (caption or aria-labelledby),
 * text in every header cell, onSortChange next to sort, onSelectionChange
 * next to selectedRows, and a rowKey on every SelectCell.
 *
 * `sortable` makes every column sortable and the element sorts the rows it
 * holds. Pass `sort` and `onSortChange` to sort them in your app, for paged
 * or server data. Other props, `className` and `ref` included, go to the
 * `<table>`.
 *
 * @example
 * <Table caption="Planets" sortable>
 *   <Table.Head>
 *     <Table.Row>
 *       <Table.ColumnHeader>Name</Table.ColumnHeader>
 *       <Table.ColumnHeader numeric>Moons</Table.ColumnHeader>
 *     </Table.Row>
 *   </Table.Head>
 *   <Table.Body>
 *     <Table.Row>
 *       <Table.RowHeader>Mars</Table.RowHeader>
 *       <Table.Cell numeric>2</Table.Cell>
 *     </Table.Row>
 *   </Table.Body>
 * </Table>
 */
export const Table = Object.assign(TableRoot, {
  Head: TableHead,
  Body: TableBody,
  Row: TableRow,
  ColumnHeader: TableColumnHeader,
  RowHeader: TableRowHeader,
  Cell: TableCell,
  SelectAllHeader: TableSelectAllHeader,
  SelectCell: TableSelectCell,
  Empty: TableEmpty,
});

function TableRoot<C extends string, A extends string = string, D extends string = string>(
  props: TableProps<C, A, D>,
): ReactElement {
  const {
    caption,
    hideCaption = false,
    children,
    sortable = false,
    sort,
    onSortChange,
    selectedRows,
    onSelectionChange,
    stickyHeader = false,
    stickyFirstColumn = false,
    busy = false,
    ascendingMessage,
    descendingMessage,
    sortableDescription = DEFAULT_SORTABLE_DESCRIPTION,
    selectAllLabel = DEFAULT_SELECT_ALL_LABEL,
    selectRowLabel = DEFAULT_SELECT_ROW_LABEL,
    ...tableProps
  } = props;
  // Rendered, not left to the element, which names the scroll region after
  // the caption by its id: the server HTML must already carry it.
  const captionId = `${useId()}caption`;
  const hostRef = useRef<HTMLElement>(null);

  useElementEvent<CustomEvent<TableSortChangeDetail>>(
    hostRef,
    'artui-sort-change',
    onSortChange && ((event) => onSortChange(event.detail)),
  );
  useElementEvent<CustomEvent<TableSelectionChangeDetail>>(
    hostRef,
    'artui-selection-change',
    onSelectionChange && ((event) => onSelectionChange(event.detail.selected)),
  );
  // The checkboxes are the element's to check, so a selection the app
  // changes goes through it, which also updates select-all.
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (selectedRows && host instanceof ArtuiTableElement) host.selectedRows = selectedRows;
  }, [selectedRows]);

  // The element makes the host a scroll region while the table overflows,
  // which can be before React hydrates: those attributes are the element's.
  return createElement(
    'artui-table',
    {
      ref: hostRef,
      'manual-sorting': sort === undefined ? undefined : '',
      'sticky-header': stickyHeader ? '' : undefined,
      'sticky-first-column': stickyFirstColumn ? '' : undefined,
      'ascending-message': ascendingMessage,
      'descending-message': descendingMessage,
      'sortable-description': props.sortableDescription,
      suppressHydrationWarning: true,
    },
    <TableContext.Provider
      value={{ sortableDescription, isSortable: sortable, sort, selectedRows, selectAllLabel, selectRowLabel }}
    >
      <table {...tableProps} aria-busy={busy ? true : undefined}>
        {caption === undefined ? null : (
          <caption id={captionId} data-visually-hidden={hideCaption ? '' : undefined}>
            {caption}
          </caption>
        )}
        {children}
      </table>
    </TableContext.Provider>,
  );
}

function TableHead(props: TableSectionProps): ReactElement {
  return <thead {...props} />;
}

function TableBody(props: TableSectionProps): ReactElement {
  return <tbody {...props} />;
}

function TableRow(props: TableRowProps): ReactElement {
  return (
    <RowContext.Provider value={useId()}>
      <tr {...props} />
    </RowContext.Provider>
  );
}

function TableColumnHeader(props: TableColumnHeaderProps): ReactElement {
  const { children, numeric = false, sortable, column, ...cellProps } = props;
  const table = useRequiredContext(TableContext, '[artui] <Table.ColumnHeader> must be rendered inside <Table>.');
  const isSortable = sortable ?? table.isSortable;
  const key = column ?? (typeof children === 'string' || typeof children === 'number' ? String(children) : undefined);
  // While the element sorts it sets aria-sort itself, after a press.
  const direction = table.sort && table.sort.column === key ? table.sort.direction : undefined;

  return (
    <th
      {...cellProps}
      scope="col"
      aria-sort={isSortable ? direction : undefined}
      data-column={isSortable ? key : undefined}
      data-numeric={numeric ? '' : undefined}
    >
      {isSortable ? (
        // eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-description is global in WAI-ARIA 1.3; the rule predates it
        <button type="button" aria-description={table.sortableDescription}>
          {children}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function TableRowHeader({ numeric = false, sortValue, ...cellProps }: TableRowHeaderProps): ReactElement {
  const rowHeaderId = useContext(RowContext) ?? undefined;
  return (
    <th
      {...cellProps}
      id={rowHeaderId}
      scope="row"
      data-numeric={numeric ? '' : undefined}
      data-sort-value={sortValue}
    />
  );
}

function TableCell({ numeric = false, sortValue, ...cellProps }: TableCellProps): ReactElement {
  return <td {...cellProps} data-numeric={numeric ? '' : undefined} data-sort-value={sortValue} />;
}

function TableSelectAllHeader(props: TableSelectAllHeaderProps): ReactElement {
  const { selectAllLabel } = useRequiredContext(
    TableContext,
    '[artui] <Table.SelectAllHeader> must be rendered inside <Table>.',
  );
  // The element sets checked and the mixed state from the row checkboxes.
  return (
    <th {...props} scope="col">
      <label>
        <input type="checkbox" aria-label={selectAllLabel} />
      </label>
    </th>
  );
}

function TableSelectCell({ rowKey, ...cellProps }: TableSelectCellProps): ReactElement {
  const { selectedRows, selectRowLabel } = useRequiredContext(
    TableContext,
    '[artui] <Table.SelectCell> must be rendered inside <Table>.',
  );
  const rowHeaderId = useContext(RowContext);
  const id = useId();
  const value = String(rowKey);
  // Unchecked by React after the first render: the element checks the boxes,
  // so a press on select-all and the app's selectedRows both reach them.
  return (
    <td {...cellProps}>
      <label>
        <input
          type="checkbox"
          id={id}
          value={value}
          defaultChecked={selectedRows?.includes(value)}
          aria-label={selectRowLabel}
          aria-labelledby={`${id} ${rowHeaderId}`}
        />
      </label>
    </td>
  );
}

function TableEmpty({ children, ...rowProps }: TableEmptyProps): ReactElement {
  // The element spans the cell across every column, which can be before
  // React hydrates.
  return (
    <tr {...rowProps} data-empty="">
      <td suppressHydrationWarning>{children}</td>
    </tr>
  );
}
