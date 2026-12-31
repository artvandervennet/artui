// @vitest-environment node
// In the node environment the .vue files compile to their SSR render
// functions, as in a Nuxt or Vite SSR build; the jsdom tests render the
// client ones. Both must produce the same HTML, which also proves the
// element module imports cleanly without a DOM.

import { describe, expect, it } from 'vitest';
import { createSSRApp, h } from 'vue';
import { renderToString } from 'vue/server-renderer';

import Pagination from '../../../components/pagination/vue/pagination.vue';

describe('Pagination (Vue) on the server', () => {
  it('renders the landmark, named page links, the "…" buttons and the icon steps into the server HTML', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Pagination, { 'aria-label': 'Pagination', page: 5, pageCount: 12, getHref: (page: number) => `?page=${page}` }),
      ),
    );

    expect(html).toBe(
      '<artui-pagination page-count="12" data-digits="2"><nav aria-label="Pagination">' +
        '<a href="?page=4" rel="prev" aria-label="Previous page"></a><ul><!--[-->' +
        '<li data-page="1" data-drop="minimal"><a href="?page=1" aria-label="Page 1">1</a><!--v-if--></li>' +
        '<li data-drop="minimal"><!--v-if--><button type="button" data-jump aria-label="Go to page">…</button></li>' +
        '<li data-page="4" data-drop="compact"><a href="?page=4" aria-label="Page 4">4</a><!--v-if--></li>' +
        '<li data-page="5"><a href="?page=5" aria-label="Page 5" aria-current="page">5</a><!--v-if--></li>' +
        '<li data-page="6" data-drop="compact"><a href="?page=6" aria-label="Page 6">6</a><!--v-if--></li>' +
        '<li data-drop="minimal"><!--v-if--><button type="button" data-jump aria-label="Go to page">…</button></li>' +
        '<li data-page="12" data-drop="minimal"><a href="?page=12" aria-label="Page 12">12</a><!--v-if--></li>' +
        '<!--]--></ul><a href="?page=6" rel="next" aria-label="Next page"></a></nav></artui-pagination>',
    );
  });

  it('holds the place of Next with an empty span on the last page of links', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Pagination, { 'aria-label': 'Pagination', page: 2, pageCount: 2, getHref: (page: number) => `?page=${page}` }),
      ),
    );

    expect(html).toContain('</ul><span aria-hidden="true"></span></nav>');
  });

  it('renders buttons with Previous marked aria-disabled on the first page', async () => {
    const html = await renderToString(
      createSSRApp(() =>
        h(Pagination, { 'aria-label': 'Pagination', page: 1, pageCount: 2, results: 'results', onPageChange: () => {} }),
      ),
    );

    expect(html).toBe(
      '<artui-pagination page-count="2" data-digits="1" results="results"><nav aria-label="Pagination">' +
        '<button type="button" aria-label="Previous page" aria-disabled="true"></button><ul><!--[-->' +
        '<li data-page="1"><button type="button" aria-label="Page 1" aria-current="page">1</button><!--v-if--></li>' +
        '<li data-page="2" data-drop="minimal"><button type="button" aria-label="Page 2">2</button><!--v-if--></li>' +
        '<!--]--></ul><button type="button" aria-label="Next page"></button></nav></artui-pagination>',
    );
  });
});
