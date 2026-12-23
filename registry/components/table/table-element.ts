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

/** `detail` of `artui-selection-change`: the values of the checked row checkboxes, in row order. */
export interface TableSelectionChangeDetail {
  selected: string[];
}

export const DEFAULT_ASCENDING_MESSAGE = 'Sorted by {column}, ascending';
export const DEFAULT_DESCENDING_MESSAGE = 'Sorted by {column}, descending';
export const DEFAULT_SORTABLE_DESCRIPTION = 'Sortable';
export const DEFAULT_SELECT_ALL_LABEL = 'Select all rows';
export const DEFAULT_SELECT_ROW_LABEL = 'Select';

const MESSAGE_ATTRIBUTES = { ascending: 'ascending-message', descending: 'descending-message' } as const;
const DEFAULT_MESSAGES = { ascending: DEFAULT_ASCENDING_MESSAGE, descending: DEFAULT_DESCENDING_MESSAGE };

/**
 * `<artui-table>` wraps one native `<table>`, which stays readable without
 * script:
 *
 * ```html
 * <artui-table sortable>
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
 * Sorting: a header cell whose only child is a `<button>` is sortable, and
 * `sortable` on the host puts that button in every column header without
 * `data-sortable="false"`. A press asks for ascending, or descending when the
 * column is sorted ascending, and fires `artui-sort-change` from the `<th>`.
 * The element sets `aria-sort` and moves the body rows itself, and keeps them
 * in that order when rows change; with `manual-sorting` the app does both.
 * Either way the new order is announced once, through a polite live region.
 *
 * Selection: a column whose header holds a checkbox is the selection column.
 * The element names the checkboxes, keeps the header one checked, mixed or
 * clear, makes it select or clear every row, and fires
 * `artui-selection-change`. `selectedRows` reads and sets the selection.
 *
 * A body row with `data-empty` is the empty state: its one cell spans every
 * column, and sorting and selection leave it out.
 */
export class ArtuiTableElement extends ArtuiElement {
  #resizeObserver: ResizeObserver | null = null;
  #observedTable: HTMLTableElement | null = null;
  #liveRegion: LiveRegion | null = null;
  /** The region attributes this element wrote, so the page's own are never removed. */
  #written = new Map<string, string>();
  /** Descriptions this element wrote on sort buttons, so a button's own is kept. */
  #writtenDescriptions = new WeakMap<HTMLButtonElement, string>();
  /** Checkbox names this element wrote, so a checkbox's own name is kept. */
  #writtenLabels = new WeakMap<HTMLInputElement, string>();
  #sorted: SortState | null = null;
  /** The order the element sorted the rows in, kept while rows come and go. */
  #ownSort: SortState | null = null;
  #isAwaitingSort = false;

  /** The values of the checked row checkboxes, in row order. */
  get selectedRows(): string[] {
    const table = getTables(this)[0];
    return table ? getSelectedValues(table) : [];
  }

  /** Checks the row checkboxes with these values and clears the others. */
  set selectedRows(values: readonly string[]) {
    const table = getTables(this)[0];
    if (!table) return;
    for (const checkbox of getRowCheckboxes(table)) checkbox.checked = values.includes(checkbox.value);
    this.#syncSelectAll(table);
  }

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
    if (this.hasAttribute('sortable')) addSortButtons(table);
    const buttons = getSortButtons(table);
    for (const button of buttons) this.#syncSortButton(button);
    if (buttons.length > 0) this.#liveRegion ??= createLiveRegionBefore(attachSlottedShadow(this));
    spanEmptyRows(table);
    this.#syncSelection(table);
    this.#keepSorted(table);
    this.#announceSortChange(table);
  }

  protected override validate(): Problem | null {
    return getMisuse(this);
  }

  protected override listen(signal: AbortSignal): void {
    // Checkboxes too are handled on click, where their new state is already
    // set: before change fires, a queued sync could put select-all back.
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

  #syncSelection(table: HTMLTableElement): void {
    const selectAll = getSelectAll(table);
    if (!selectAll) return;
    this.#writeLabel(selectAll, this.getAttribute('select-all-label') ?? DEFAULT_SELECT_ALL_LABEL);

    // "Select" and the row header, as in "Select Mars": the checkbox names
    // itself first through its own aria-label.
    const label = this.getAttribute('select-row-label') ?? DEFAULT_SELECT_ROW_LABEL;
    for (const checkbox of getRowCheckboxes(table)) {
      const rowHeader = getRowHeader(checkbox);
      if (!rowHeader || !this.#writeLabel(checkbox, label)) continue;
      setAttribute(checkbox, 'aria-labelledby', `${ensureId(checkbox, 'artui-table-select')} ${ensureId(rowHeader, 'artui-table-row')}`);
    }
    this.#syncSelectAll(table);
  }

  /** Writes aria-label unless the checkbox has a name of its own; true when it wrote. */
  #writeLabel(checkbox: HTMLInputElement, label: string): boolean {
    const current = checkbox.getAttribute('aria-label');
    const isOwnName =
      (current !== null && current !== this.#writtenLabels.get(checkbox)) ||
      (!this.#writtenLabels.has(checkbox) && (checkbox.hasAttribute('aria-labelledby') || hasLabelText(checkbox)));
    if (isOwnName) return false;
    setAttribute(checkbox, 'aria-label', label);
    this.#writtenLabels.set(checkbox, label);
    return true;
  }

  #syncSelectAll(table: HTMLTableElement): void {
    const selectAll = getSelectAll(table);
    if (!selectAll) return;
    const checkboxes = getRowCheckboxes(table);
    const checkedCount = checkboxes.filter((checkbox) => checkbox.checked).length;
    selectAll.checked = checkboxes.length > 0 && checkedCount === checkboxes.length;
    selectAll.indeterminate = checkedCount > 0 && checkedCount < checkboxes.length;
  }

  // After a press the element owns the order: a row the app adds or changes
  // moves into place. Before a press it moves nothing, so server HTML and
  // what a framework hydrates stay as they are.
  #keepSorted(table: HTMLTableElement): void {
    if (!this.#ownSort) return;
    const { header, direction } = this.#ownSort;
    if (this.hasAttribute('manual-sorting') || !table.contains(header) || header.getAttribute('aria-sort') !== direction) {
      this.#ownSort = null;
      return;
    }
    sortRows(table, header.cellIndex, direction, this.#getCollator());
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
    if (event.target instanceof HTMLInputElement) {
      this.#handleCheckbox(event.target);
      return;
    }
    const table = getTables(this)[0];
    const button = event.target instanceof Element ? event.target.closest('button') : null;
    if (!table || !button || !getSortButtons(table).includes(button as HTMLButtonElement)) return;

    const header = button.parentElement as HTMLTableCellElement;
    const direction: SortDirection = header.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
    this.#isAwaitingSort = true;
    if (!this.hasAttribute('manual-sorting')) {
      for (const other of table.tHead?.querySelectorAll('th[aria-sort]') ?? []) other.removeAttribute('aria-sort');
      header.setAttribute('aria-sort', direction);
      this.#ownSort = { header, direction };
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

  #handleCheckbox(input: HTMLInputElement): void {
    const table = getTables(this)[0];
    const selectAll = table ? getSelectAll(table) : null;
    if (!table || !selectAll) return;
    const checkboxes = getRowCheckboxes(table);
    if (input === selectAll) {
      for (const checkbox of checkboxes) checkbox.checked = selectAll.checked;
    } else if (!checkboxes.includes(input)) {
      return;
    }
    this.#syncSelectAll(table);
    this.emit<TableSelectionChangeDetail>('artui-selection-change', { selected: getSelectedValues(table) });
  }

  #getCollator(): Intl.Collator {
    const language = this.closest('[lang]')?.getAttribute('lang') || undefined;
    return new Intl.Collator(language, { numeric: true, sensitivity: 'base' });
  }
}

defineElement('artui-table', ArtuiTableElement);

interface SortState {
  header: HTMLTableCellElement;
  direction: SortDirection;
}

const INTERACTIVE = 'a[href], button, input, select, textarea';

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
  // Only a selection checkbox may come before it.
  const isRowStart =
    cell.rowSpan === 1 &&
    cells.slice(0, index).every((other) => other.localName === 'td' && other.querySelector('input[type="checkbox"]')) &&
    cells.slice(index + 1).every((other) => other.localName === 'td');
  return isRowStart ? 'row' : null;
}

// The header's content moves into the button, so the button keeps the
// column's name and any markup in it, such as an <abbr>.
function addSortButtons(table: HTMLTableElement): void {
  for (const header of table.tHead?.querySelectorAll<HTMLTableCellElement>('th') ?? []) {
    if (header.dataset.sortable === 'false' || header.querySelector(INTERACTIVE)) continue;
    const button = document.createElement('button');
    button.type = 'button';
    button.append(...Array.from(header.childNodes));
    header.append(button);
  }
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
// state, and only when the order changes, so sync stays idempotent. The rows
// go back before the node that followed the last one: Vue marks the ends of
// a list with nodes of its own, and rows moved past them would be left
// behind when Vue removes the list.
function sortRows(table: HTMLTableElement, index: number, direction: SortDirection, collator: Intl.Collator): void {
  const factor = direction === 'ascending' ? 1 : -1;
  for (const body of Array.from(table.tBodies)) {
    const rows = getDataRows(body);
    const entries = rows.map((row) => ({ row, value: getSortValue(row, index) }));
    const compare = getComparison(
      entries.map(({ value }) => value),
      collator,
    );
    const sorted = [...entries].sort((a, b) => {
      // Empty cells go last in both orders: they hold nothing to compare.
      if (a.value === '' || b.value === '') return Number(a.value === '') - Number(b.value === '');
      return factor * compare(a.value, b.value);
    });
    if (sorted.every(({ row }, position) => row === rows[position])) continue;

    const end = rows.at(-1)?.nextSibling ?? null;
    for (const { row } of sorted) moveBefore(body, row, end);
  }
}

// Numbers when every value is one, moments in time when every value is an
// ISO date, else text in the page's language.
function getComparison(values: string[], collator: Intl.Collator): (a: string, b: string) => number {
  const filled = values.filter((value) => value !== '');
  if (filled.every((value) => Number.isFinite(Number(value)))) return (a, b) => Number(a) - Number(b);
  if (filled.every(isIsoDate)) return (a, b) => Date.parse(a) - Date.parse(b);
  return (a, b) => collator.compare(a, b);
}

function isIsoDate(value: string): boolean {
  return /^\d{4}-\d{2}-\d{2}/.test(value) && Number.isFinite(Date.parse(value));
}

// moveBefore() keeps focus and state in the row; Safari has none yet.
function moveBefore(parent: Element, node: Element, reference: Node | null): void {
  const element = parent as Element & { moveBefore?: (node: Node, reference: Node | null) => void };
  if (element.moveBefore) element.moveBefore(node, reference);
  else parent.insertBefore(node, reference);
}

function getDataRows(body: HTMLTableSectionElement): HTMLTableRowElement[] {
  return Array.from(body.rows).filter((row) => !row.hasAttribute('data-empty'));
}

function spanEmptyRows(table: HTMLTableElement): void {
  const width = getWidth(Array.from(table.tHead?.rows ?? []));
  for (const row of table.querySelectorAll<HTMLTableRowElement>(':scope > tbody > tr[data-empty]')) {
    const cell = row.cells[0];
    if (row.cells.length === 1 && cell && width > 0 && cell.colSpan !== width) cell.colSpan = width;
  }
}

function getSelectAll(table: HTMLTableElement): HTMLInputElement | null {
  return table.tHead?.querySelector<HTMLInputElement>('th input[type="checkbox"]') ?? null;
}

/** The checkboxes in the selection column of the body rows. */
function getRowCheckboxes(table: HTMLTableElement): HTMLInputElement[] {
  const header = getSelectAll(table)?.closest('th');
  if (!header) return [];
  return Array.from(table.tBodies)
    .flatMap(getDataRows)
    .flatMap((row) => row.cells[header.cellIndex]?.querySelector<HTMLInputElement>('input[type="checkbox"]') ?? []);
}

function getSelectedValues(table: HTMLTableElement): string[] {
  return getRowCheckboxes(table)
    .filter((checkbox) => checkbox.checked)
    .map((checkbox) => checkbox.value);
}

function getRowHeader(checkbox: HTMLInputElement): HTMLTableCellElement | null {
  return checkbox.closest('tr')?.querySelector<HTMLTableCellElement>(':scope > th[scope="row"]') ?? null;
}

function hasLabelText(checkbox: HTMLInputElement): boolean {
  return Array.from(checkbox.labels ?? []).some((label) => getText(label) !== '');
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

// Before the table, not after it: the region is out of the flow and stands where it would have
// been. After a table that scrolls inside the host that is below the host's end, outside what
// the host clips, and the page would scroll down to it.
function createLiveRegionBefore(root: ShadowRoot): LiveRegion {
  const holder = document.createElement('div');
  root.prepend(holder);
  return createLiveRegion(holder);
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
    getSortMisuse(host, table) ??
    getSelectionMisuse(table)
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
      if (getAccessibleName(cell, 'text') !== '' || isSelectHeader(cell)) continue;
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
    if (getAccessibleName(header, 'text') === '' && !isSelectHeader(header)) {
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
  const bodyRows = [...Array.from(table.tBodies).flatMap(getDataRows), ...Array.from(table.tFoot?.rows ?? [])];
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

  if (buttons.length === 0) return null;
  if (host.hasAttribute('manual-sorting')) {
    const unkeyed = buttons.find((button) => !(button.parentElement as HTMLElement).hasAttribute('data-column'));
    return unkeyed
      ? {
          message: `Sortable header "${getText(unkeyed)}" has no data-column. With manual-sorting your app sorts by that key: write it, such as data-column="name".`,
        }
      : null;
  }
  const rows = Array.from(table.tBodies).flatMap(getDataRows);
  const hasSpans = rows.some((row) => Array.from(row.cells).some((cell) => cell.colSpan > 1 || cell.rowSpan > 1));
  if (hasSpans || (table.tHead?.rows.length ?? 0) > 1) {
    return {
      message:
        'The element sorts rows by cell position, which cells that span rows or columns and a second header row break. Remove colspan, rowspan and the extra header row, or sort in your app with manual-sorting.',
    };
  }
  return null;
}

function getSelectionMisuse(table: HTMLTableElement): Problem | null {
  for (const [index, checkbox] of getRowCheckboxes(table).entries()) {
    if (isPlaceholderText(getAccessibleName(checkbox, 'label')) && !getRowHeader(checkbox)) {
      return {
        wcag: WCAG_NAME_ROLE_VALUE,
        message: `The checkbox of row ${index + 1} has no name. Start the row with a <th scope="row">, which names it, or give the checkbox aria-label.`,
      };
    }
    const nameProblem = getNameProblem(checkbox, { subject: `The checkbox of row ${index + 1}`, source: 'label' });
    if (nameProblem) return nameProblem;
    if (!checkbox.hasAttribute('value')) {
      return {
        message: `The checkbox of row ${index + 1} has no value. Write the row's key in value, so the selection says which rows are chosen.`,
      };
    }
  }
  return null;
}

function isSelectHeader(cell: HTMLTableCellElement): boolean {
  return cell.localName === 'th' && cell.closest('thead') !== null && cell.querySelector('input[type="checkbox"]') !== null;
}

/** The number of columns of the widest row. */
function getWidth(rows: HTMLTableRowElement[]): number {
  return Math.max(0, ...rows.map((row) => Array.from(row.cells).reduce((sum, cell) => sum + cell.colSpan, 0)));
}

function getText(element: Element): string {
  return (element.textContent ?? '').replace(/\s+/g, ' ').trim();
}
