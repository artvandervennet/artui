import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { flush, mount } from '../helpers';
import { installResizeObserver, resize } from './resize-observer';

import '../../components/table/table-element';

import type { TableSortChangeDetail } from '../../components/table/table-element';

const ERROR = 'data-artui-error';

const HEAD = '<thead><tr><th scope="col">Name</th><th scope="col">Moons</th></tr></thead>';
const BODY = '<tbody><tr><th scope="row">Mars</th><td>2</td></tr><tr><th scope="row">Earth</th><td>1</td></tr></tbody>';

function table(inner = HEAD + BODY, attributes = '', caption = '<caption>Planets</caption>'): string {
  return `<table${attributes}>${caption}${inner}</table>`;
}

function page(inner = table(), host = ''): string {
  return `<artui-table${host}>${inner}</artui-table>`;
}

function sortHead(attributes = ''): string {
  return (
    '<thead><tr>' +
    `<th scope="col"${attributes}><button type="button">Name</button></th>` +
    '<th scope="col"><button type="button">Moons</button></th>' +
    '<th scope="col">Discovered</th>' +
    '</tr></thead>'
  );
}

function row(name: string, moons: string, discovered = ''): string {
  return `<tr><th scope="row">${name}</th><td>${moons}</td><td>${discovered}</td></tr>`;
}

const SORT_BODY = `<tbody>${row('mars', '2')}${row('Zoë', '10')}${row('Émile', '-3')}${row('earth', '1')}</tbody>`;

function sortable(host = ' sort-rows', head = sortHead(), body = SORT_BODY): string {
  return page(table(head + body), host);
}

function getHeader(host: HTMLElement, index: number): HTMLTableCellElement {
  return host.querySelectorAll<HTMLTableCellElement>('thead th')[index] as HTMLTableCellElement;
}

function getButton(host: HTMLElement, index: number): HTMLButtonElement {
  return host.querySelectorAll<HTMLButtonElement>('thead button')[index] as HTMLButtonElement;
}

function getRowNames(host: HTMLElement): string[] {
  return Array.from(host.querySelectorAll('tbody th'), (cell) => cell.textContent ?? '');
}

function getAnnouncement(host: HTMLElement): string {
  return host.shadowRoot?.querySelector('[role="status"]')?.textContent ?? '';
}

async function press(button: HTMLButtonElement): Promise<void> {
  button.click();
  await flush();
}

describe('<artui-table>', () => {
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

  describe('header scope', () => {
    it('adds scope="col" to a header cell in <thead>', async () => {
      const host = await mount(page(table('<thead><tr><th>Name</th><th>Moons</th></tr></thead>' + BODY)), 'artui-table');

      expect(getHeader(host, 0).getAttribute('scope')).toBe('col');
    });

    it('adds scope="row" to the header cell that starts a body row', async () => {
      const host = await mount(page(table(HEAD + '<tbody><tr><th>Mars</th><td>2</td></tr></tbody>')), 'artui-table');

      expect(host.querySelector('tbody th')?.getAttribute('scope')).toBe('row');
    });

    it('keeps the scope the markup set', async () => {
      const host = await mount(page(table(HEAD + '<tbody><tr><th scope="col">Mars</th><td>2</td></tr></tbody>')), 'artui-table');

      expect(host.querySelector('tbody th')?.getAttribute('scope')).toBe('col');
    });

    it('leaves a header cell in the middle of a body row without scope', async () => {
      const host = await mount(page(table(HEAD + '<tbody><tr><td>Mars</td><th>2</th></tr></tbody>')), 'artui-table');

      expect(host.querySelector('tbody th')?.hasAttribute('scope')).toBe(false);
    });
  });

  describe('scroll region', () => {
    it('is no region while the table fits', async () => {
      const host = await mount(page(), 'artui-table');

      await resize(host, 300, 300);

      expect(host.hasAttribute('role')).toBe(false);
    });

    it('becomes a region when the table is wider than the host', async () => {
      const host = await mount(page(), 'artui-table');

      await resize(host, 600, 300);

      expect(host.getAttribute('role')).toBe('region');
    });

    it('takes keyboard focus while the table is wider than the host', async () => {
      const host = await mount(page(), 'artui-table');

      await resize(host, 600, 300);

      expect(host.getAttribute('tabindex')).toBe('0');
    });

    it('names the region after the caption', async () => {
      const host = await mount(page(), 'artui-table');

      await resize(host, 600, 300);

      expect(host.getAttribute('aria-labelledby')).toBe(host.querySelector('caption')?.id);
    });

    it("names the region after the table's aria-labelledby", async () => {
      const host = await mount(
        `<h2 id="planets">Planets</h2>${page(table(undefined, ' aria-labelledby="planets"', ''))}`,
        'artui-table',
      );

      await resize(host, 600, 300);

      expect(host.getAttribute('aria-labelledby')).toBe('planets');
    });

    it('stops being a region once the table fits again', async () => {
      const host = await mount(page(), 'artui-table');
      await resize(host, 600, 300);

      await resize(host, 300, 300);

      expect(host.getAttributeNames().filter((name) => name !== ERROR)).toEqual([]);
    });

    it('keeps its tabindex while it has focus', async () => {
      const host = await mount(page(), 'artui-table');
      await resize(host, 600, 300);
      host.focus();

      await resize(host, 300, 300);

      expect(host.getAttribute('tabindex')).toBe('0');
    });

    it('keeps a tabindex the page set', async () => {
      const host = await mount(page(undefined, ' tabindex="-1"'), 'artui-table');
      await resize(host, 600, 300);

      await resize(host, 300, 300);

      expect(host.getAttribute('tabindex')).toBe('-1');
    });
  });

  describe('sort buttons', () => {
    it('describes each sort button as sortable', async () => {
      const host = await mount(sortable(), 'artui-table');

      expect(getButton(host, 0).getAttribute('aria-description')).toBe('Sortable');
    });

    it('takes the description from sortable-description', async () => {
      const host = await mount(sortable(' sort-rows sortable-description="Sorteerbaar"'), 'artui-table');

      expect(getButton(host, 0).getAttribute('aria-description')).toBe('Sorteerbaar');
    });

    it('keeps a description the button has', async () => {
      const head = sortHead().replace('<button type="button">Name', '<button type="button" aria-description="Sort by name">Name');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(getButton(host, 0).getAttribute('aria-description')).toBe('Sort by name');
    });

    it('adds type="button" to a sort button without a type', async () => {
      const head = sortHead().replace('<button type="button">Name', '<button>Name');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(getButton(host, 0).type).toBe('button');
    });
  });

  describe('sorting the rows itself (sort-rows)', () => {
    it('sorts ascending on the first press', async () => {
      const host = await mount(sortable(), 'artui-table');

      await press(getButton(host, 0));

      expect(getHeader(host, 0).getAttribute('aria-sort')).toBe('ascending');
    });

    it('sorts descending on the second press', async () => {
      const host = await mount(sortable(), 'artui-table');
      await press(getButton(host, 0));

      await press(getButton(host, 0));

      expect(getHeader(host, 0).getAttribute('aria-sort')).toBe('descending');
    });

    it('sorts ascending again on the third press', async () => {
      const host = await mount(sortable(), 'artui-table');
      await press(getButton(host, 0));
      await press(getButton(host, 0));

      await press(getButton(host, 0));

      expect(getHeader(host, 0).getAttribute('aria-sort')).toBe('ascending');
    });

    it('starts a column sorted descending in the markup at ascending', async () => {
      const host = await mount(sortable(' sort-rows', sortHead(' aria-sort="descending"')), 'artui-table');

      await press(getButton(host, 0));

      expect(getHeader(host, 0).getAttribute('aria-sort')).toBe('ascending');
    });

    it('takes aria-sort off the column sorted before', async () => {
      const host = await mount(sortable(), 'artui-table');
      await press(getButton(host, 0));

      await press(getButton(host, 1));

      expect(getHeader(host, 0).hasAttribute('aria-sort')).toBe(false);
    });

    it('orders text by the language of the page, ignoring case and accents', async () => {
      const host = await mount(sortable(), 'artui-table');

      await press(getButton(host, 0));

      expect(getRowNames(host)).toEqual(['earth', 'Émile', 'mars', 'Zoë']);
    });

    it('orders text descending on the second press', async () => {
      const host = await mount(sortable(), 'artui-table');
      await press(getButton(host, 0));

      await press(getButton(host, 0));

      expect(getRowNames(host)).toEqual(['Zoë', 'mars', 'Émile', 'earth']);
    });

    it('orders a column of numbers as numbers', async () => {
      const host = await mount(sortable(), 'artui-table');

      await press(getButton(host, 1));

      expect(getRowNames(host)).toEqual(['Émile', 'earth', 'mars', 'Zoë']);
    });

    it('orders decimals as numbers', async () => {
      const body = `<tbody>${row('a', '1.5')}${row('b', '1.25')}${row('c', '0.9')}</tbody>`;
      const host = await mount(sortable(' sort-rows', sortHead(), body), 'artui-table');

      await press(getButton(host, 1));

      expect(getRowNames(host)).toEqual(['c', 'b', 'a']);
    });

    it('orders by data-sort-value when a cell has one', async () => {
      const body =
        '<tbody>' +
        '<tr><th scope="row">a</th><td data-sort-value="12104">12,104</td><td></td></tr>' +
        '<tr><th scope="row">b</th><td data-sort-value="980">980</td><td></td></tr>' +
        '</tbody>';
      const host = await mount(sortable(' sort-rows', sortHead(), body), 'artui-table');

      await press(getButton(host, 1));

      expect(getRowNames(host)).toEqual(['b', 'a']);
    });

    it('orders dates by the datetime of a <time>', async () => {
      const discovered = (date: string, text: string): string => `<time datetime="${date}">${text}</time>`;
      const head = sortHead().replace('<th scope="col">Discovered</th>', '<th scope="col"><button type="button">Discovered</button></th>');
      const body = `<tbody>${row('a', '1', discovered('2024-11-02', '2 November'))}${row('b', '1', discovered('2024-03-01', '1 March'))}</tbody>`;
      const host = await mount(sortable(' sort-rows', head, body), 'artui-table');

      await press(getButton(host, 2));

      expect(getRowNames(host)).toEqual(['b', 'a']);
    });

    it('keeps the order of equal rows', async () => {
      const body = `<tbody>${row('first', '1')}${row('second', '1')}${row('third', '0')}</tbody>`;
      const host = await mount(sortable(' sort-rows', sortHead(), body), 'artui-table');

      await press(getButton(host, 1));

      expect(getRowNames(host)).toEqual(['third', 'first', 'second']);
    });

    it('keeps focus on the pressed button', async () => {
      const host = await mount(sortable(), 'artui-table');
      getButton(host, 0).focus();

      await press(getButton(host, 0));

      expect(document.activeElement).toBe(getButton(host, 0));
    });

    it('fires artui-sort-change from the header cell with the column and direction', async () => {
      const host = await mount(sortable(), 'artui-table');
      let detail: TableSortChangeDetail | null = null;
      getHeader(host, 1).addEventListener('artui-sort-change', (event) => {
        detail = (event as CustomEvent<TableSortChangeDetail>).detail;
      });

      await press(getButton(host, 1));

      expect(detail).toEqual({ column: 'Moons', direction: 'ascending' });
    });

    it('names the column after data-column when the header has one', async () => {
      const host = await mount(sortable(' sort-rows', sortHead(' data-column="name"')), 'artui-table');
      let column = '';
      host.addEventListener('artui-sort-change', (event) => {
        column = (event as CustomEvent<TableSortChangeDetail>).detail.column;
      });

      await press(getButton(host, 0));

      expect(column).toBe('name');
    });

    it('announces the new order', async () => {
      const host = await mount(sortable(), 'artui-table');

      await press(getButton(host, 0));
      await flush();

      expect(getAnnouncement(host)).toBe('Sorted by Name, ascending');
    });

    it('announces with descending-message', async () => {
      const host = await mount(sortable(' sort-rows descending-message="Gesorteerd op {column}, aflopend"'), 'artui-table');
      await press(getButton(host, 0));

      await press(getButton(host, 0));
      await flush();

      expect(getAnnouncement(host)).toBe('Gesorteerd op Name, aflopend');
    });
  });

  describe('sorting by the app (without sort-rows)', () => {
    it('leaves the rows where they are', async () => {
      const host = await mount(sortable(''), 'artui-table');

      await press(getButton(host, 0));

      expect(getRowNames(host)).toEqual(['mars', 'Zoë', 'Émile', 'earth']);
    });

    it('leaves aria-sort to the app', async () => {
      const host = await mount(sortable(''), 'artui-table');

      await press(getButton(host, 0));

      expect(getHeader(host, 0).hasAttribute('aria-sort')).toBe(false);
    });

    it('asks for the next direction of the sorted column', async () => {
      const host = await mount(sortable('', sortHead(' aria-sort="ascending"')), 'artui-table');
      let direction = '';
      host.addEventListener('artui-sort-change', (event) => {
        direction = (event as CustomEvent<TableSortChangeDetail>).detail.direction;
      });

      await press(getButton(host, 0));

      expect(direction).toBe('descending');
    });

    it('announces once the app sets aria-sort after a press', async () => {
      const host = await mount(sortable(''), 'artui-table');
      await press(getButton(host, 0));

      getHeader(host, 0).setAttribute('aria-sort', 'ascending');
      await flush();
      await flush();

      expect(getAnnouncement(host)).toBe('Sorted by Name, ascending');
    });

    it('stays silent when aria-sort changes without a press', async () => {
      const host = await mount(sortable(''), 'artui-table');

      getHeader(host, 0).setAttribute('aria-sort', 'ascending');
      await flush();
      await flush();

      expect(getAnnouncement(host)).toBe('');
    });
  });

  describe('correct markup', () => {
    it('reports nothing for a table with a caption and headers', async () => {
      const host = await mount(page(), 'artui-table');

      expect(host.hasAttribute(ERROR)).toBe(false);
    });

    it('reports nothing for a table named by aria-labelledby', async () => {
      const host = await mount(`<h2 id="planets">Planets</h2>${page(table(undefined, ' aria-labelledby="planets"', ''))}`, 'artui-table');

      expect(host.hasAttribute(ERROR)).toBe(false);
    });

    it('reports nothing for an empty-looking header with visually hidden text', async () => {
      const head = '<thead><tr><th scope="col">Name</th><th scope="col"><span data-visually-hidden>Actions</span></th></tr></thead>';
      const host = await mount(page(table(head + BODY)), 'artui-table');

      expect(host.hasAttribute(ERROR)).toBe(false);
    });

    it('reports nothing for a sortable table', async () => {
      const host = await mount(sortable(), 'artui-table');

      expect(host.hasAttribute(ERROR)).toBe(false);
    });
  });

  describe('misuse', () => {
    it('reports a host without a table', async () => {
      const host = await mount('<artui-table><div>Planets</div></artui-table>', 'artui-table');

      expect(host.getAttribute(ERROR)).toBe('Put one <table> directly inside <artui-table>.');
    });

    it('reports two tables', async () => {
      const host = await mount(page(table() + table()), 'artui-table');

      expect(host.getAttribute(ERROR)).toBe('It wraps one table. Give each <table> its own <artui-table>.');
    });

    it('reports role="presentation" on the table', async () => {
      const host = await mount(page(table(undefined, ' role="presentation"')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has role="presentation"/);
    });

    it('reports role="grid" on the table', async () => {
      const host = await mount(page(table(undefined, ' role="grid"')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has role="grid"/);
    });

    it('reports a table without a name', async () => {
      const host = await mount(page(table(undefined, '', '')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has no name/);
    });

    it('reports an empty caption', async () => {
      const host = await mount(page(table(undefined, '', '<caption> </caption>')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has no name/);
    });

    it('reports a caption next to aria-labelledby', async () => {
      const host = await mount(`<h2 id="planets">Planets</h2>${page(table(undefined, ' aria-labelledby="planets"'))}`, 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has both a <caption> and aria-labelledby/);
    });

    it('reports aria-label on the table', async () => {
      const host = await mount(page(table(undefined, ' aria-label="Planets"', '')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table is named by aria-label/);
    });

    it('reports an aria-labelledby that points nowhere', async () => {
      const host = await mount(page(table(undefined, ' aria-labelledby="missing"', '')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has aria-labelledby="missing", but no element has that id/);
    });

    it('reports a table nested in a cell', async () => {
      const nested = '<tbody><tr><th scope="row">Mars</th><td><table><tr><td>2</td></tr></table></td></tr></tbody>';
      const host = await mount(page(table(HEAD + nested)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^A table is nested in a cell/);
    });

    it('reports a table without header cells', async () => {
      const host = await mount(page(table('<tbody><tr><td>Mars</td><td>2</td></tr></tbody>')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has no header cells/);
    });

    it('reports a <td> in <thead>', async () => {
      const head = '<thead><tr><td>Name</td><th scope="col">Moons</th></tr></thead>';
      const host = await mount(page(table(head + BODY)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^<thead> holds a <td> \("Name"\)/);
    });

    it('reports a table without <thead>', async () => {
      const host = await mount(page(table(BODY)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has no <thead>/);
    });

    it('reports a column without a header cell', async () => {
      const body = '<tbody><tr><th scope="row">Mars</th><td>2</td><td>1877</td></tr></tbody>';
      const host = await mount(page(table(HEAD + body)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Column 3 has no header cell in <thead>/);
    });

    it('reports a table of one column', async () => {
      const inner = '<thead><tr><th scope="col">Planet</th></tr></thead><tbody><tr><td>Mars</td></tr></tbody>';
      const host = await mount(page(table(inner)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The table has one column/);
    });

    it('reports an empty header cell', async () => {
      const head = '<thead><tr><th scope="col">Name</th><th scope="col"></th></tr></thead>';
      const host = await mount(page(table(head + BODY)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Header cell 2 of <thead> is empty/);
    });

    it('reports a header cell whose scope it cannot tell', async () => {
      const host = await mount(page(table(HEAD + '<tbody><tr><td>Mars</td><th>2</th></tr></tbody>')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Header cell "2" has no scope/);
    });

    it('reports a spanning header cell in <thead> without scope', async () => {
      const head = '<thead><tr><th colspan="2">Planets</th></tr><tr><th>Name</th><th>Moons</th></tr></thead>';
      const host = await mount(page(table(head + BODY)), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Header cell "Planets" has no scope/);
    });

    it('reports aria-sort="none"', async () => {
      const host = await mount(sortable(' sort-rows', sortHead(' aria-sort="none"')), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Header "Name" has aria-sort="none"/);
    });

    it('reports aria-sort on two headers', async () => {
      const head = sortHead(' aria-sort="ascending"').replace('<th scope="col"><button type="button">Moons', '<th scope="col" aria-sort="descending"><button type="button">Moons');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Two headers have aria-sort/);
    });

    it('reports aria-sort on a sort button', async () => {
      const head = sortHead().replace('<button type="button">Name', '<button type="button" aria-sort="ascending">Name');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The sort button "Name" has aria-sort/);
    });

    it('reports aria-sort on a header without a sort button', async () => {
      const head = sortHead().replace('<th scope="col">Discovered', '<th scope="col" aria-sort="ascending">Discovered');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Header "Discovered" has aria-sort but no sort button/);
    });

    it('reports a sort button named by an id that does not exist', async () => {
      const head = sortHead().replace('<button type="button">Name', '<button type="button" aria-labelledby="nope">Name');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Sort button 1 has aria-labelledby="nope", but no element has that id/);
    });

    it('reports a sort button that submits', async () => {
      const head = sortHead().replace('<button type="button">Name', '<button type="submit">Name');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^The sort button "Name" has type="submit"/);
    });

    it('reports a header that is a clickable cell', async () => {
      const head = sortHead().replace('<th scope="col">Discovered', '<th scope="col" role="button" tabindex="0">Discovered');
      const host = await mount(sortable(' sort-rows', head), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^Header "Discovered" has role="button"/);
    });

    it('reports a message pattern without {column}', async () => {
      const host = await mount(sortable(' sort-rows ascending-message="Sorted"'), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^ascending-message="Sorted" has no \{column\}/);
    });

    it('reports cells that span columns in a table it sorts', async () => {
      const body = '<tbody><tr><th scope="row">Mars</th><td colspan="2">2</td></tr></tbody>';
      const host = await mount(sortable(' sort-rows', sortHead(), body), 'artui-table');

      expect(host.getAttribute(ERROR)).toMatch(/^sort-rows sorts by cell position/);
    });

    it('logs the problem with its WCAG criterion', async () => {
      await mount(page(table(undefined, '', '')), 'artui-table');

      expect(errorSpy).toHaveBeenCalledWith(expect.stringContaining('[artui] <artui-table> [WCAG 1.3.1]'));
    });

    it('clears the report once the markup is fixed', async () => {
      const host = await mount(page(table(undefined, '', '')), 'artui-table');

      host.querySelector('table')?.prepend(Object.assign(document.createElement('caption'), { textContent: 'Planets' }));
      await flush();

      expect(host.hasAttribute(ERROR)).toBe(false);
    });
  });
});
