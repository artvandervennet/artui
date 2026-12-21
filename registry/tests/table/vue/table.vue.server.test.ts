// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. This also proves the element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Table from '../../../components/table/vue/table.vue';
import TableBody from '../../../components/table/vue/table-body.vue';
import TableCell from '../../../components/table/vue/table-cell.vue';
import TableColumnHeader from '../../../components/table/vue/table-column-header.vue';
import TableHead from '../../../components/table/vue/table-head.vue';
import TableRow from '../../../components/table/vue/table-row.vue';
import TableRowHeader from '../../../components/table/vue/table-row-header.vue';

function renderPage(props: Record<string, unknown> = { caption: 'Planets' }): Promise<string> {
  return renderToString(
    createSSRApp(() =>
      h(Table, props as never, () => [
        h(TableHead, () =>
          h(TableRow, () => [
            h(TableColumnHeader, () => 'Name'),
            h(TableColumnHeader, { numeric: true, sortable: true, sortDirection: 'descending', onSortChange: () => {} }, () => 'Moons'),
          ]),
        ),
        h(TableBody, () =>
          h(TableRow, () => [h(TableRowHeader, () => 'Mars'), h(TableCell, { numeric: true }, () => '2')]),
        ),
      ]),
    ),
  );
}

describe('Table (Vue) on the server', () => {
  it('renders the finished table into the server HTML', async () => {
    const html = await renderPage();

    expect(html).toBe(
      '<artui-table><table>' +
        '<caption id="v-0-caption">Planets</caption><!--[-->' +
        '<thead><!--[--><tr><!--[-->' +
        '<th scope="col"><!--[-->Name<!--]--></th>' +
        '<th scope="col" aria-sort="descending" data-numeric><button type="button" aria-description="Sortable"><!--[-->Moons<!--]--></button></th>' +
        '<!--]--></tr><!--]--></thead>' +
        '<tbody><!--[--><tr><!--[-->' +
        '<th scope="row"><!--[-->Mars<!--]--></th>' +
        '<td data-numeric><!--[-->2<!--]--></td>' +
        '<!--]--></tr><!--]--></tbody>' +
        '<!--]--></table></artui-table>',
    );
  });

  it('renders the host attributes the element reads', async () => {
    const html = await renderPage({
      caption: 'Planets',
      stickyHeader: true,
      ascendingMessage: 'Op {column}, oplopend',
      descendingMessage: 'Op {column}, aflopend',
      sortableDescription: 'Sorteerbaar',
    });

    expect(html.startsWith('<artui-table sticky-header ascending-message="Op {column}, oplopend" descending-message="Op {column}, aflopend" sortable-description="Sorteerbaar">')).toBe(true);
  });

  it('renders a hidden caption with data-visually-hidden', async () => {
    const html = await renderPage({ caption: 'Planets', hideCaption: true });

    expect(html).toContain('<caption id="v-0-caption" data-visually-hidden>Planets</caption>');
  });
});
