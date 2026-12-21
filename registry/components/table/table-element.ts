import { getAccessibleName, getNameProblem, isPlaceholderText } from '../../lib/accessible-name';
import { ArtuiElement, defineElement } from '../../lib/artui-element';
import { ensureId, setAttribute } from '../../lib/dom';
import { createLiveRegion } from '../../lib/live-region';
import { attachSlottedShadow } from '../../lib/shadow';
import { WCAG_INFO_AND_RELATIONSHIPS, WCAG_NAME_ROLE_VALUE } from '../../lib/wcag';

import './table.css';

import type { Problem } from '../../lib/dev-report';
import type { LiveRegion } from '../../lib/live-region';

export const SORT_DIRECTIONS = ['ascending', 'descending'] as const;

export type SortDirection = (typeof SORT_DIRECTIONS)[number];

/** `detail` of `artui-sort-change`: the column the user pressed and the order it asks for. */
export interface TableSortChangeDetail {
  /** The header's `data-column`, else its text. */
  column: string;
  direction: SortDirection;
}

export const DEFAULT_ASCENDING_MESSAGE = 'Sorted by {column}, ascending';
export const DEFAULT_DESCENDING_MESSAGE = 'Sorted by {column}, descending';
export const DEFAULT_SORTABLE_DESCRIPTION = 'Sortable';

const MESSAGE_ATTRIBUTES = { ascending: 'ascending-message', descending: 'descending-message' } as const;
const DEFAULT_MESSAGES = { ascending: DEFAULT_ASCENDING_MESSAGE, descending: DEFAULT_DESCENDING_MESSAGE };

/**
 * `<artui-table>` wraps one native `<table>`, which stays readable without
 * script:
 *
 * ```html
 * <artui-table>
 *   <table>
 *     <caption>Planets</caption>
 *     <thead><tr><th scope="col">Name</th><th scope="col">Moons</th></tr></thead>
 *     <tbody><tr><th scope="row">Mars</th><td>2</td></tr></tbody>
 *   </table>
 * </artui-table>
 * ```
 *
 * The element adds a missing `scope` where the place of the header cell
 * settles it. While the table is wider than the host, the host is a
 * `role="region"` named after the table, with `tabindex="0"`, so keyboard
 * users can scroll it; once the table fits, those go again.
 *
 * A header cell whose only child is a `<button>` is sortable. A press asks
 * for ascending, or descending when the column is sorted ascending, and fires
 * `artui-sort-change` from the `<th>`. With `sort-rows` the element also sets
 * `aria-sort` and moves the body rows itself; without it the app sorts and
 * sets `aria-sort`. Either way the new order is announced once, through a
 * polite live region (`ascending-message`, `descending-message`).
 */
export class ArtuiTableElement extends ArtuiElement {
  #resizeObserver: ResizeObserver | null = null;
  #observedTable: HTMLTableElement | null = null;
  #liveRegion: LiveRegion | null = null;
  /** The region attributes this element wrote, so the page's own are never removed. */
  #written = new Map<string, string>();
  /** Descriptions this element wrote on sort buttons, so a button's own is kept. */
  #writtenDescriptions = new WeakMap<HTMLButtonElement, string>();
  #sorted: { header: HTMLTableCellElement; direction: SortDirection } | null = null;
  #isAwaitingSort = false;

  override connectedCallback(): void {
    // Created here, not as a field, so the module loads where there is no DOM.
    this.#resizeObserver = new ResizeObserver(() => this.requestUpdate());
    this.#resizeObserver.observe(this);
    super.connectedCallback();
  }

  override disconnectedCallback(): void {
    this.#resizeObserver?.disconnect();
    this.#resizeObserver = null;
    this.#observedTable = null;
    super.disconnectedCallback();
  }

  protected sync(): void {
    const table = getTables(this)[0] ?? null;
    this.#observeTable(table);
    this.#syncRegion(table);
    if (!table) return;

    addScopes(table);
    const buttons = getSortButtons(table);
    for (const button of buttons) this.#syncSortButton(button);
    if (buttons.length > 0) this.#liveRegion ??= createLiveRegion(attachSlottedShadow(this));
    this.#announceSortChange(table);
  }

  protected override validate(): Problem | null {
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    this.addEventListener('click', (event) => this.#handleClick(event), { signal });
    // The region keeps its tabindex while focused; drop it once focus leaves.
    this.addEventListener('focusout', () => this.requestUpdate(), { signal });
  }

  // The table can grow while the host keeps its size, so both are watched.
  #observeTable(table: HTMLTableElement | null): void {
    if (table === this.#observedTable) return;
    if (this.#observedTable) this.#resizeObserver?.unobserve(this.#observedTable);
    if (table) this.#resizeObserver?.observe(table);
    this.#observedTable = table;
  }

  // Only while it scrolls: a region and a Tab stop that scroll nothing would
  // be noise for screen reader and keyboard users.
  #syncRegion(table: HTMLTableElement | null): void {
    const isScrolling =
      table !== null &&
      (this.scrollWidth > this.clientWidth ||
        (this.hasAttribute('sticky-header') && this.scrollHeight > this.clientHeight));
    if (!isScrolling && this.matches(':focus')) return;

    const nameId = table && isScrolling ? getNameId(table) : null;
    this.#writeRegionAttribute('role', isScrolling ? 'region' : null);
    this.#writeRegionAttribute('tabindex', isScrolling ? '0' : null);
    this.#writeRegionAttribute('aria-labelledby', nameId);
  }

  #writeRegionAttribute(name: 'role' | 'tabindex' | 'aria-labelledby', value: string | null): void {
    const current = this.getAttribute(name);
    if (current !== null && current !== this.#written.get(name)) return;
    setAttribute(this, name, value);
    if (value === null) this.#written.delete(name);
    else this.#written.set(name, value);
  }

  #syncSortButton(button: HTMLButtonElement): void {
    if (!button.hasAttribute('type')) setAttribute(button, 'type', 'button');
    const description = this.getAttribute('sortable-description') ?? DEFAULT_SORTABLE_DESCRIPTION;
    const current = button.getAttribute('aria-description');
    if (current !== null && current !== this.#writtenDescriptions.get(button)) return;
    setAttribute(button, 'aria-description', description);
    this.#writtenDescriptions.set(button, description);
  }

  // Announced only after a press, so the order the page loads with, or one
  // the app sets by itself, stays silent; and only once aria-sort changed,
  // so a press the app refuses stays silent too.
  #announceSortChange(table: HTMLTableElement): void {
    const sorted = getSorted(table);
    const hasChanged = sorted?.header !== this.#sorted?.header || sorted?.direction !== this.#sorted?.direction;
    this.#sorted = sorted;
    if (!hasChanged || !sorted || !this.#isAwaitingSort) return;

    this.#isAwaitingSort = false;
    const button = sorted.header.querySelector<HTMLButtonElement>(':scope > button');
    const pattern = this.getAttribute(MESSAGE_ATTRIBUTES[sorted.direction]) ?? DEFAULT_MESSAGES[sorted.direction];
    this.#liveRegion?.announce(pattern.replaceAll('{column}', button ? getAccessibleName(button, 'text') : ''));
  }

  #handleClick(event: Event): void {
    const table = getTables(this)[0];
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!table || !button || !getSortButtons(table).includes(button as HTMLButtonElement)) return;

    const header = button.parentElement as HTMLTableCellElement;
    const direction: SortDirection = header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    this.#isAwaitingSort = true;
    if (this.hasAttribute('sort-rows')) {
      for (const other of table.tHead?.querySelectorAll('th[aria-sort]') ?? []) other.removeAttribute('aria-sort');
      header.setAttribute('aria-sort', direction);
      sortRows(table, header.cellIndex, direction, this.#getCollator());
      this.update();
    }

    const column = header.dataset.column ?? getAccessibleName(button, 'text');
    header.dispatchEvent(
      new CustomEvent<TableSortChangeDetail>('artui-sort-change', {
        detail: { column, direction },
        bubbles: true,
        composed: true,
      }),
    );
  }

  #getCollator(): Intl.Collator {
    const language = this.closest('[lang]')?.getAttribute('lang') || undefined;
    return new Intl.Collator(language, { numeric: true, sensitivity: 'base' });
  }
}

defineElement('artui-table', ArtuiTableElement);

function getTables(host: HTMLElement): HTMLTableElement[] {
  return Array.from(host.querySelectorAll<HTMLTableElement>(':scope > table'));
}

/** The id the region takes its name from: the caption's, or the table's aria-labelledby. */
function getNameId(table: HTMLTableElement): string | null {
  if (table.hasAttribute('aria-labelledby')) return table.getAttribute('aria-labelledby');
  return table.caption ? ensureId(table.caption, 'artui-table-caption') : null;
}

// A header cell in <thead> heads a column, and one that starts a body row of
// data cells heads that row. Every other place is left to the author.
function addScopes(table: HTMLTableElement): void {
  for (const row of Array.from(table.rows)) {
    const cells = Array.from(row.cells);
    for (const [index, cell] of cells.entries()) {
      if (cell.localName !== 'th' || cell.hasAttribute('scope')) continue;
      const scope = getInferredScope(row, cells, cell, index);
      if (scope) cell.setAttribute('scope', scope);
    }
  }
}

function getInferredScope(
  row: HTMLTableRowElement,
  cells: HTMLTableCellElement[],
  cell: HTMLTableCellElement,
  index: number,
): 'col' | 'row' | null {
  if (row.parentElement?.localName === 'thead') return cell.colSpan === 1 ? 'col' : null;
  const isRowStart = index === 0 && cell.rowSpan === 1 && cells.slice(1).every((other) => other.localName === 'td');
  return isRowStart ? 'row' : null;
}

function getSortButtons(table: HTMLTableElement): HTMLButtonElement[] {
  return Array.from(table.tHead?.querySelectorAll<HTMLButtonElement>('th > button') ?? []);
}

function getSorted(table: HTMLTableElement): { header: HTMLTableCellElement; direction: SortDirection } | null {
  for (const header of table.tHead?.querySelectorAll<HTMLTableCellElement>('th[aria-sort]') ?? []) {
    const direction = header.getAttribute('aria-sort');
    if (direction === 'ascending' || direction === 'descending') return { header, direction };
  }
  return null;
}

// Moves the existing rows, never copies, so whatever they hold keeps its
// state. append() and not moveBefore(): Safari has no moveBefore.
function sortRows(table: HTMLTableElement, index: number, direction: SortDirection, collator: Intl.Collator): void {
  const factor = direction === 'ascending' ? 1 : -1;
  for (const body of Array.from(table.tBodies)) {
    const entries = Array.from(body.rows, (row) => ({ row, value: getSortValue(row, index) }));
    const isNumeric = entries.every(({ value }) => value === '' || Number.isFinite(Number(value)));
    entries.sort((a, b) => {
      // Empty cells go last in both orders: they hold nothing to compare.
      if (a.value === '' || b.value === '') return Number(a.value === '') - Number(b.value === '');
      return factor * (isNumeric ? Number(a.value) - Number(b.value) : collator.compare(a.value, b.value));
    });
    for (const { row } of entries) body.append(row);
  }
}

// data-sort-value for formatted text such as "12,104", else the datetime of
// a <time>, else the text.
function getSortValue(row: HTMLTableRowElement, index: number): string {
  const cell = row.cells[index];
  if (!cell) return '';
  const value =
    cell.dataset.sortValue ?? cell.querySelector('time[datetime]')?.getAttribute('datetime') ?? cell.textContent ?? '';
  return value.trim();
}

function getMisuse(host: HTMLElement): Problem | null {
  const tables = getTables(host);
  const table = tables[0];
  if (!table) return { wcag: WCAG_INFO_AND_RELATIONSHIPS, message: 'Put one <table> directly inside <artui-table>.' };
  if (tables.length > 1) {
    return { wcag: WCAG_INFO_AND_RELATIONSHIPS, message: 'It wraps one table. Give each <table> its own <artui-table>.' };
  }
  return (
    getRoleMisuse(table) ??
    getNameMisuse(table) ??
    getStructureMisuse(table) ??
    getHeaderMisuse(table) ??
    getColumnMisuse(table) ??
    getSortMisuse(host, table)
  );
}

function getRoleMisuse(table: HTMLTableElement): Problem | null {
  const role = table.getAttribute('role');
  if (role === null || role === 'table') return null;
  if (role === 'presentation' || role === 'none') {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `The table has role="${role}", which hides its rows and columns from screen readers. Lay out a page with CSS grid, not a table; for data, remove the role.`,
    };
  }
  if (role === 'grid' || role === 'treegrid') {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: `The table has role="${role}", which promises arrow keys between cells that <artui-table> does not give. Remove the role.`,
    };
  }
  return { wcag: WCAG_NAME_ROLE_VALUE, message: `The table has role="${role}". Remove it: a <table> is a table.` };
}

function getNameMisuse(table: HTMLTableElement): Problem | null {
  const caption = table.caption;
  const hasLabelledBy = table.hasAttribute('aria-labelledby');
  if (table.hasAttribute('aria-label')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'The table is named by aria-label, which nobody sees. Write the name in a <caption> (data-visually-hidden hides it), or point aria-labelledby at a visible heading.',
    };
  }
  if (caption && hasLabelledBy) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'The table has both a <caption> and aria-labelledby. Keep one: aria-labelledby replaces the caption for screen readers.',
    };
  }
  if (hasLabelledBy) return getNameProblem(table, { subject: 'The table' });
  if (caption && !isPlaceholderText(caption.textContent ?? '')) return null;
  return {
    wcag: WCAG_INFO_AND_RELATIONSHIPS,
    message:
      'The table has no name. Add a <caption> as its first child (data-visually-hidden hides it), or aria-labelledby pointing at a visible heading.',
  };
}

function getStructureMisuse(table: HTMLTableElement): Problem | null {
  if (table.querySelector('table')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'A table is nested in a cell. Screen readers lose track of which table a cell belongs to: split it into separate tables, or lay the cell out with CSS.',
    };
  }
  if (!table.querySelector('th')) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message:
        'The table has no header cells. Put a <th scope="col"> per column in <thead>; a table without headers is a layout, so use CSS grid instead.',
    };
  }
  if (!table.tHead) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The table has no <thead>. Put the column headers in <thead><tr><th scope="col">…</th></tr></thead>.',
    };
  }
  const dataCell = table.tHead.querySelector('td');
  if (dataCell) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `<thead> holds a <td> ("${getText(dataCell)}"). Make it a <th scope="col">: only a <th> is read as the header of its column.`,
    };
  }
  return null;
}

function getHeaderMisuse(table: HTMLTableElement): Problem | null {
  const headRows = Array.from(table.tHead?.rows ?? []);
  for (const row of headRows) {
    for (const [index, cell] of Array.from(row.cells).entries()) {
      if (getAccessibleName(cell, 'text') !== '') continue;
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `Header cell ${index + 1} of <thead> is empty. Write the name of its column; wrap it in <span data-visually-hidden> if it must not show.`,
      };
    }
  }

  for (const header of table.querySelectorAll<HTMLTableCellElement>('th')) {
    const role = header.getAttribute('role');
    if (role !== null && role !== 'columnheader' && role !== 'rowheader') {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Header "${getText(header)}" has role="${role}". Remove it and put a <button type="button"> inside the header cell instead.`,
      };
    }
    if (getAccessibleName(header, 'text') === '') {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: 'A row header is empty. Write the name of its row; wrap it in <span data-visually-hidden> if it must not show.',
      };
    }
    if (!header.hasAttribute('scope')) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `Header cell "${getText(header)}" has no scope, and its place does not say whether it heads a row or a column. Add scope="col", "row", "colgroup" or "rowgroup".`,
      };
    }
  }
  return null;
}

function getColumnMisuse(table: HTMLTableElement): Problem | null {
  const headWidth = getWidth(Array.from(table.tHead?.rows ?? []));
  const bodyRows = [...Array.from(table.tBodies).flatMap((body) => Array.from(body.rows)), ...Array.from(table.tFoot?.rows ?? [])];
  const bodyWidth = getWidth(bodyRows);
  if (bodyWidth > headWidth) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: `Column ${headWidth + 1} has no header cell in <thead>. Add a <th scope="col"> for it.`,
    };
  }
  if (Math.max(headWidth, bodyWidth) === 1) {
    return {
      wcag: WCAG_INFO_AND_RELATIONSHIPS,
      message: 'The table has one column, which reads better as a list: use <ul>, or a table only when there are columns to compare.',
    };
  }
  return null;
}

function getSortMisuse(host: HTMLElement, table: HTMLTableElement): Problem | null {
  for (const [direction, name] of Object.entries(MESSAGE_ATTRIBUTES)) {
    const pattern = host.getAttribute(name);
    if (pattern !== null && !pattern.includes('{column}')) {
      return {
        wcag: WCAG_INFO_AND_RELATIONSHIPS,
        message: `${name}="${pattern}" has no {column}. Write where the column's name goes, such as "${DEFAULT_MESSAGES[direction as SortDirection]}".`,
      };
    }
  }

  const headers = Array.from(table.tHead?.querySelectorAll<HTMLTableCellElement>('th') ?? []);
  const sortedHeaders = headers.filter((header) => header.hasAttribute('aria-sort'));
  for (const header of sortedHeaders) {
    const value = header.getAttribute('aria-sort') ?? '';
    if (!(SORT_DIRECTIONS as readonly string[]).includes(value)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Header "${getText(header)}" has aria-sort="${value}". Remove it: only the sorted column has aria-sort, "ascending" or "descending".`,
      };
    }
    if (!header.querySelector(':scope > button')) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `Header "${getText(header)}" has aria-sort but no sort button. Put a <button type="button"> with the column's name in the header cell.`,
      };
    }
  }
  if (sortedHeaders.length > 1) {
    return {
      wcag: WCAG_NAME_ROLE_VALUE,
      message: 'Two headers have aria-sort. Only the column the rows are sorted by has it.',
    };
  }

  const buttons = getSortButtons(table);
  for (const [index, button] of buttons.entries()) {
    const nameProblem = getNameProblem(button, { subject: `Sort button ${index + 1}`, source: 'text' });
    if (nameProblem) return nameProblem;
    const name = getAccessibleName(button, 'text');
    if (button.hasAttribute('aria-sort')) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The sort button "${name}" has aria-sort. Put aria-sort on its <th>, where screen readers read it.`,
      };
    }
    if (button.type !== 'button') {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The sort button "${name}" has type="${button.type}". Use type="button", so a press never submits a form.`,
      };
    }
  }

  if (!host.hasAttribute('sort-rows') || buttons.length === 0) return null;
  const hasSpans = Array.from(table.rows).some((row) => Array.from(row.cells).some((cell) => cell.colSpan > 1 || cell.rowSpan > 1));
  if (hasSpans || (table.tHead?.rows.length ?? 0) > 1) {
    return {
      message:
        'sort-rows sorts by cell position, which cells that span rows or columns and a second header row break. Remove colspan, rowspan and the extra header row, or sort in your app without sort-rows.',
    };
  }
  return null;
}

/** The number of columns of the widest row. */
function getWidth(rows: HTMLTableRowElement[]): number {
  return Math.max(0, ...rows.map((row) => Array.from(row.cells).reduce((sum, cell) => sum + cell.colSpan, 0)));
}

function getText(element: Element): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}
