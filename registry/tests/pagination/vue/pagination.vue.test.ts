import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { defineComponent, h, ref } from 'vue';

import Pagination from '../../../components/pagination/vue/pagination.vue';
import { flush } from '../../helpers';
import { hydrateVue, mountVue } from '../../vue-helpers';

const ERROR = 'data-artui-error';

function getHref(page: number): string {
  return `?page=${page}`;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-pagination') as HTMLElement;
}

function links(props: Record<string, unknown> = {}) {
  return () => h(Pagination, { 'aria-label': 'Pagination', page: 4, pageCount: 12, getHref, ...props });
}

const ResultsPages = defineComponent({
  props: { withResults: Boolean },
  setup(props) {
    const page = ref(4);
    return () => [
      h('h2', { id: 'results' }, `Results, page ${page.value}`),
      h(Pagination, {
        'aria-label': 'Pagination',
        page: page.value,
        pageCount: 12,
        results: props.withResults ? 'results' : undefined,
        onPageChange: (next: number) => (page.value = next),
      }),
    ];
  },
});

describe('Pagination (Vue)', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    history.replaceState(null, '', location.pathname);
    document.body.innerHTML = '';
  });

  describe('links', () => {
    it('renders a navigation landmark named by aria-label', async () => {
      await mountVue(links());

      expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    });

    it('links each page to the URL getHref gives', async () => {
      await mountVue(links());

      expect(screen.getByRole('link', { name: 'Page 5' })).toHaveAttribute('href', '?page=5');
    });

    it('marks the current page', async () => {
      await mountVue(links());

      expect(screen.getByRole('link', { name: 'Page 4' })).toHaveAttribute('aria-current', 'page');
    });

    it('leaves Previous out on the first page', async () => {
      await mountVue(links({ page: 1 }));

      expect(screen.queryByRole('link', { name: 'Previous page' })).toBeNull();
    });

    it('leaves Next out on the last page', async () => {
      await mountVue(links({ page: 12 }));

      expect(screen.queryByRole('link', { name: 'Next page' })).toBeNull();
    });

    it('stands a gap in for the pages left out', async () => {
      await mountVue(links({ page: 6 }));

      expect(screen.getAllByText('…')).toHaveLength(2);
    });

    it('shows more pages at the ends with boundary-count 2', async () => {
      await mountVue(links({ page: 6, boundaryCount: 2 }));

      expect(screen.getByRole('link', { name: 'Page 11' })).toBeInTheDocument();
    });

    it('names the pages from page-label', async () => {
      await mountVue(links({ pageLabel: 'Pagina {page}' }));

      expect(screen.getByRole('link', { name: 'Pagina 5' })).toBeInTheDocument();
    });

    it('names Previous from previous-label', async () => {
      await mountVue(links({ previousLabel: 'Vorige' }));

      expect(screen.getByRole('link', { name: 'Vorige' })).toBeInTheDocument();
    });

    it('draws Next as an icon, without words', async () => {
      await mountVue(links());

      expect(screen.getByRole('link', { name: 'Next page' })).toBeEmptyDOMElement();
    });

    it('puts Previous before the list of pages, so it stays at the start of the row', async () => {
      await mountVue(links());

      expect(screen.getByRole('link', { name: 'Previous page' }).nextElementSibling).toBe(screen.getByRole('list'));
    });

    it("holds Next's place on the last page, so nothing moves", async () => {
      await mountVue(links({ page: 12 }));

      expect(screen.getByRole('list').nextElementSibling).toHaveAttribute('aria-hidden', 'true');
    });

    it('marks the first of the pages hidden in a compact row to show "…"', async () => {
      await mountVue(links({ page: 4 }));

      expect(screen.getByRole('link', { name: 'Page 2' }).parentElement).toHaveAttribute('data-gap');
    });

    it('writes the digits of the last page', async () => {
      await mountVue(links({ pageCount: 250 }));

      expect(getHost()).toHaveAttribute('data-digits', '3');
    });

    it('puts class on the host', async () => {
      await mountVue(links({ class: 'results-pages' }));

      expect(getHost()).toHaveClass('results-pages');
    });
  });

  describe('buttons', () => {
    it('calls the @page-change listener with the page pressed', async () => {
      const handlePageChange = vi.fn();
      await mountVue(() => h(Pagination, { 'aria-label': 'Pagination', page: 4, pageCount: 12, onPageChange: handlePageChange }));

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));

      expect(handlePageChange).toHaveBeenCalledWith(5);
    });

    it('moves the current page when the app takes the change', async () => {
      await mountVue(ResultsPages);

      await userEvent.click(screen.getByRole('button', { name: 'Next page' }));
      await flush();

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page');
    });

    it('keeps Previous on the first page, marked aria-disabled', async () => {
      await mountVue(() => h(Pagination, { 'aria-label': 'Pagination', page: 1, pageCount: 12, onPageChange: () => {} }));

      expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('moves focus to the results once they show the new page', async () => {
      await mountVue(() => h(ResultsPages, { withResults: true }));

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));
      await flush();

      expect(screen.getByRole('heading', { name: 'Results, page 5' })).toHaveFocus();
    });
  });

  describe('going to a typed page', () => {
    function getJump(): HTMLElement {
      return screen.getAllByRole('button', { name: 'Go to page' })[0] as HTMLElement;
    }

    /** The "…" of the gap before the last page; the first one, on page 4, shows only in a compact row. */
    function getLastJump(): HTMLElement {
      return screen.getAllByRole('button', { name: 'Go to page' }).at(-1) as HTMLElement;
    }

    it('renders each gap as a button named "Go to page"', async () => {
      await mountVue(links({ page: 6 }));

      expect(screen.getAllByRole('button', { name: 'Go to page' })).toHaveLength(2);
    });

    it('names the "…" buttons from jump-label', async () => {
      await mountVue(links({ page: 6, jumpLabel: 'Ga naar pagina' }));

      expect(screen.getAllByRole('button', { name: 'Ga naar pagina' })).toHaveLength(2);
    });

    it('gives a page that stands for hidden pages in a compact row a "…" button', async () => {
      await mountVue(links({ page: 4 }));

      expect(screen.getByRole('link', { name: 'Page 2' }).parentElement).toContainElement(getJump());
    });

    it('calls the @page-change listener with the page typed', async () => {
      const handlePageChange = vi.fn();
      await mountVue(() => h(Pagination, { 'aria-label': 'Pagination', page: 6, pageCount: 12, onPageChange: handlePageChange }));

      await userEvent.click(getJump());
      await userEvent.keyboard('9{Enter}');

      expect(handlePageChange).toHaveBeenCalledWith(9);
    });

    it('moves focus to the typed page once the app shows it', async () => {
      await mountVue(ResultsPages);

      await userEvent.click(getLastJump());
      await userEvent.keyboard('9{Enter}');
      await flush();

      expect(screen.getByRole('button', { name: 'Page 9' })).toHaveFocus();
    });

    it('goes to the URL get-href gives for the page typed between links', async () => {
      await mountVue(links({ page: 6, getHref: (page: number) => `#page-${page}` }));

      await userEvent.click(getJump());
      await userEvent.keyboard('9{Enter}');

      expect(location.hash).toBe('#page-9');
    });
  });

  describe('hydration', () => {
    it('hydrates links without a mismatch', async () => {
      const { warnings } = await hydrateVue(links());

      expect(warnings).toEqual([]);
    });

    it('hydrates buttons without a mismatch', async () => {
      const { warnings } = await hydrateVue(() => h(ResultsPages, { withResults: true }));

      expect(warnings).toEqual([]);
    });
  });

  describe('development checks', () => {
    it('reports nothing for a pagination used as documented', async () => {
      await mountVue(links());

      expect(getHost()).not.toHaveAttribute(ERROR);
    });

    it('reports get-href together with a @page-change listener, which vue-tsc lets through', async () => {
      await mountVue(links({ onPageChange: () => {} }));

      expect(getHost().querySelector('nav')?.getAttribute(ERROR)).toContain('both get-href and a @page-change listener');
    });

    it('reports a page past page-count', async () => {
      await mountVue(links({ page: 15 }));

      expect(getHost().getAttribute(ERROR)).toContain('Page 15 is current, but there are 12 pages');
    });
  });
});
