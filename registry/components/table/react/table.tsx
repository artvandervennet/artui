import { createContext, createElement, useId, useRef } from 'react';

import { useElementEvent } from '../../../lib/use-element-event';
import { useRequiredContext } from '../../../lib/use-required-context';
import { DEFAULT_SORTABLE_DESCRIPTION } from '../table-element';

import '../table-element';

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
import type { SortDirection, TableSortChangeDetail } from '../table-element';

/** A message with `{column}` in it. A string from a translation function passes; a literal without `{column}` does not. */
export type SortPattern<P extends string> = string extends P
  ? string
  : P extends `${string}{column}${string}`
    ? P
    : never;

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

type TableOwnProps<A extends string, D extends string> = {
  /** One Table.Head, then one or more Table.Body. */
  children: ReactNode;
  /** Keeps the header in view while the rows scroll; the table then scrolls within a set height. */
  stickyHeader?: boolean;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, ascending". */
  ascendingMessage?: SortPattern<A>;
  /** Announced after a sort, with `{column}`. Default "Sorted by {column}, descending". */
  descendingMessage?: SortPattern<D>;
  /** What screen readers add to each sort button. Default "Sortable". */
  sortableDescription?: AccessibleText;
  ref?: Ref<HTMLTableElement>;
  /** Nobody sees aria-label: pass caption (hideCaption hides it) or aria-labelledby. */
  'aria-label'?: never;
  /** A data table keeps its table role. */
  role?: never;
};

export type TableProps<C extends string = string, A extends string = string, D extends string = string> =
  TableNameProps<C> &
    TableOwnProps<A, D> &
    Omit<TableHTMLAttributes<HTMLTableElement>, keyof TableOwnProps<A, D> | 'aria-labelledby' | 'summary'>;

export type TableSectionProps = HTMLAttributes<HTMLTableSectionElement> & { children: ReactNode };

export type TableRowProps = HTMLAttributes<HTMLTableRowElement> & { children: ReactNode };

/** Header text: required, so a header cell is never empty. Wrap it in `<span data-visually-hidden>` to hide it. */
export type TableHeaderContent = Exclude<ReactNode, null | undefined | boolean>;

type SortProps =
  | {
      /** Renders the header as a sort button. Pass onSortChange with it. */
      sortable: true;
      /** The order the rows are in, by this column; leave it out while another column sorts them. */
      sortDirection?: SortDirection;
      /** Runs with the order the user asks for: your app sorts the rows and passes sortDirection. */
      onSortChange: (direction: SortDirection) => void;
    }
  | { sortable?: false; sortDirection?: never; onSortChange?: never };

type HeaderOwnProps = {
  children: TableHeaderContent;
  /** Aligns the column's numbers on their last digit. Set it on the column's cells too. */
  numeric?: boolean;
  /** The component sets the scope. */
  scope?: never;
  /** Comes from sortDirection. */
  'aria-sort'?: never;
};

export type TableColumnHeaderProps = HeaderOwnProps &
  SortProps &
  Omit<ThHTMLAttributes<HTMLTableCellElement>, keyof HeaderOwnProps | 'children'>;

export type TableRowHeaderProps = HeaderOwnProps & Omit<ThHTMLAttributes<HTMLTableCellElement>, keyof HeaderOwnProps>;

export type TableCellProps = TdHTMLAttributes<HTMLTableCellElement> & {
  /** Aligns a number on its last digit, as its column header does with numeric. */
  numeric?: boolean;
};

interface TableContextValue {
  sortableDescription: string;
}

const TableContext = createContext<TableContextValue | null>(null);

/**
 * React layer for `<artui-table>`. It renders a native `<table>` with its
 * caption, sections and header cells, `scope` included, so the server HTML is
 * the finished table. The types require a name (caption or aria-labelledby),
 * text in every header cell, and onSortChange on a sortable column. Sorting
 * is the app's: sort the rows and pass sortDirection to the column they are
 * sorted by; the element announces the new order. Other props, `className`
 * and `ref` included, go to the `<table>`.
 *
 * @example
 * <Table caption="Planets">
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
});

function TableRoot<C extends string, A extends string = string, D extends string = string>(
  props: TableProps<C, A, D>,
): ReactElement {
  const {
    caption,
    hideCaption = false,
    children,
    stickyHeader = false,
    ascendingMessage,
    descendingMessage,
    sortableDescription = DEFAULT_SORTABLE_DESCRIPTION,
    ...tableProps
  } = props;
  // Rendered, not left to the element, which names the scroll region after
  // the caption by its id: the server HTML must already carry it.
  const captionId = `${useId()}caption`;

  // The element makes the host a scroll region while the table overflows,
  // which can be before React hydrates: those attributes are the element's.
  return createElement(
    'artui-table',
    {
      'sticky-header': stickyHeader ? '' : undefined,
      'ascending-message': ascendingMessage,
      'descending-message': descendingMessage,
      'sortable-description': props.sortableDescription,
      suppressHydrationWarning: true,
    },
    <TableContext.Provider value={{ sortableDescription }}>
      <table {...tableProps}>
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
  return <tr {...props} />;
}

function TableColumnHeader(props: TableColumnHeaderProps): ReactElement {
  const { children, numeric = false, sortable, sortDirection, onSortChange, ...cellProps } = props;
  const { sortableDescription } = useRequiredContext(
    TableContext,
    '[artui] <Table.ColumnHeader> must be rendered inside <Table>.',
  );
  const ref = useRef<HTMLTableCellElement>(null);
  useElementEvent<CustomEvent<TableSortChangeDetail>>(
    ref,
    'artui-sort-change',
    onSortChange && ((event) => onSortChange(event.detail.direction)),
  );

  return (
    <th ref={ref} {...cellProps} scope="col" aria-sort={sortDirection} data-numeric={numeric ? '' : undefined}>
      {sortable ? (
        // eslint-disable-next-line jsx-a11y/role-supports-aria-props -- aria-description is global in WAI-ARIA 1.3; the rule predates it
        <button type="button" aria-description={sortableDescription}>
          {children}
        </button>
      ) : (
        children
      )}
    </th>
  );
}

function TableRowHeader({ numeric = false, ...cellProps }: TableRowHeaderProps): ReactElement {
  return <th {...cellProps} scope="row" data-numeric={numeric ? '' : undefined} />;
}

function TableCell({ numeric = false, ...cellProps }: TableCellProps): ReactElement {
  return <td {...cellProps} data-numeric={numeric ? '' : undefined} />;
}
