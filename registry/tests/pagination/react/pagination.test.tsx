import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Pagination } from '../../../components/pagination/react/pagination';
import { flush, hydrate } from '../../helpers';

import type { ReactElement } from 'react';

const ERROR = 'data-artui-error';

function getHref(page: number): string {
  return `?page=${page}`;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-pagination') as HTMLElement;
}

function ResultsPages({ withResults = false }: { withResults?: boolean }): ReactElement {
  const [page, setPage] = useState(4);
  return (
    <>
      <h2 id="results">Results, page {page}</h2>
      <Pagination
        aria-label="Pagination"
        page={page}
        pageCount={12}
        onPageChange={setPage}
        results={withResults ? 'results' : undefined}
      />
    </>
  );
}

describe('Pagination (React)', () => {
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
    it('renders a navigation landmark named by aria-label', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('navigation', { name: 'Pagination' })).toBeInTheDocument();
    });

    it('names the landmark by aria-labelledby', () => {
      render(
        <>
          <h2 id="pages-title">Pages of results</h2>
          <Pagination aria-labelledby="pages-title" page={4} pageCount={12} getHref={getHref} />
        </>,
      );

      expect(screen.getByRole('navigation', { name: 'Pages of results' })).toBeInTheDocument();
    });

    it('links each page to the URL getHref gives', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Page 5' })).toHaveAttribute('href', '?page=5');
    });

    it('marks the current page', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Page 4' })).toHaveAttribute('aria-current', 'page');
    });

    it('links Previous to the page before, with rel="prev"', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Previous page' })).toHaveAttribute('href', '?page=3');
    });

    it('links Next to the page after, with rel="next"', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Next page' })).toHaveAttribute('rel', 'next');
    });

    it('leaves Previous out on the first page', () => {
      render(<Pagination aria-label="Pagination" page={1} pageCount={12} getHref={getHref} />);

      expect(screen.queryByRole('link', { name: 'Previous page' })).toBeNull();
    });

    it('leaves Next out on the last page', () => {
      render(<Pagination aria-label="Pagination" page={12} pageCount={12} getHref={getHref} />);

      expect(screen.queryByRole('link', { name: 'Next page' })).toBeNull();
    });

    it('stands a gap in for the pages left out', () => {
      render(<Pagination aria-label="Pagination" page={6} pageCount={12} getHref={getHref} />);

      expect(screen.getAllByText('…')).toHaveLength(2);
    });

    it('shows fewer pages with siblingCount 0', () => {
      render(<Pagination aria-label="Pagination" page={6} pageCount={12} siblingCount={0} getHref={getHref} />);

      expect(screen.queryByRole('link', { name: 'Page 5' })).toBeNull();
    });

    it('shows more pages at the ends with boundaryCount 2', () => {
      render(<Pagination aria-label="Pagination" page={6} pageCount={12} boundaryCount={2} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Page 11' })).toBeInTheDocument();
    });

    it('draws Previous as an icon, without words', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Previous page' })).toBeEmptyDOMElement();
    });

    it('puts Next after the list of pages, so it stays at the end of the row', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Next page' }).previousElementSibling).toBe(screen.getByRole('list'));
    });

    it("holds Previous's place on the first page, so nothing moves", () => {
      render(<Pagination aria-label="Pagination" page={1} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('list').previousElementSibling).toHaveAttribute('aria-hidden', 'true');
    });

    it('marks the pages beside the current one to give way first when the row does not fit', () => {
      render(<Pagination aria-label="Pagination" page={7} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Page 6' }).parentElement).toHaveAttribute('data-drop', 'compact');
    });

    it('writes the digits of the last page into the server HTML', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={250} getHref={getHref} />);

      expect(getHost()).toHaveAttribute('data-digits', '3');
    });

    it('puts className on the host', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} className="results-pages" />);

      expect(getHost()).toHaveClass('results-pages');
    });
  });

  describe('labels', () => {
    it('names the pages from pageLabel', () => {
      render(<Pagination aria-label="Paginering" page={4} pageCount={12} getHref={getHref} pageLabel="Pagina {page}" />);

      expect(screen.getByRole('link', { name: 'Pagina 5' })).toBeInTheDocument();
    });

    it('names Previous from previousLabel', () => {
      render(<Pagination aria-label="Paginering" page={4} pageCount={12} getHref={getHref} previousLabel="Vorige" />);

      expect(screen.getByRole('link', { name: 'Vorige' })).toBeInTheDocument();
    });

    it('names Next from nextLabel', () => {
      render(<Pagination aria-label="Paginering" page={4} pageCount={12} getHref={getHref} nextLabel="Volgende" />);

      expect(screen.getByRole('link', { name: 'Volgende' })).toBeInTheDocument();
    });
  });

  describe('buttons', () => {
    it('renders buttons when the list updates in place', () => {
      render(<ResultsPages />);

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute('type', 'button');
    });

    it('calls onPageChange with the page pressed', async () => {
      const handlePageChange = vi.fn();
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} onPageChange={handlePageChange} />);
      await flush();

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));

      expect(handlePageChange).toHaveBeenCalledWith(5);
    });

    it('moves the current page when the app takes the change', async () => {
      render(<ResultsPages />);
      await flush();

      await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveAttribute('aria-current', 'page');
    });

    it('keeps Previous on the first page, marked aria-disabled', () => {
      render(<Pagination aria-label="Pagination" page={1} pageCount={12} onPageChange={() => {}} />);

      expect(screen.getByRole('button', { name: 'Previous page' })).toHaveAttribute('aria-disabled', 'true');
    });

    it('keeps focus on the button pressed while the list re-renders', async () => {
      render(<ResultsPages />);
      await flush();

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveFocus();
    });

    it('moves focus to the results once they show the new page', async () => {
      render(<ResultsPages withResults />);
      await flush();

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

    it('renders each gap as a button named "Go to page"', () => {
      render(<Pagination aria-label="Pagination" page={6} pageCount={12} getHref={getHref} />);

      expect(screen.getAllByRole('button', { name: 'Go to page' })).toHaveLength(2);
    });

    it('names the "…" buttons from jumpLabel', () => {
      render(<Pagination aria-label="Paginering" page={6} pageCount={12} getHref={getHref} jumpLabel="Ga naar pagina" />);

      expect(screen.getAllByRole('button', { name: 'Ga naar pagina' })).toHaveLength(2);
    });

    it('gives a page that stands for hidden pages in a compact row a "…" button', () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);

      expect(screen.getByRole('link', { name: 'Page 2' }).parentElement).toContainElement(getJump());
    });

    it('calls onPageChange with the page typed', async () => {
      const handlePageChange = vi.fn();
      render(<Pagination aria-label="Pagination" page={6} pageCount={12} onPageChange={handlePageChange} />);
      await flush();

      await userEvent.click(getJump());
      await userEvent.keyboard('9{Enter}');

      expect(handlePageChange).toHaveBeenCalledWith(9);
    });

    it('moves focus to the typed page once the app shows it', async () => {
      render(<ResultsPages />);
      await flush();

      await userEvent.click(getLastJump());
      await userEvent.keyboard('9{Enter}');
      await flush();

      expect(screen.getByRole('button', { name: 'Page 9' })).toHaveFocus();
    });

    it('goes to the URL getHref gives for the page typed between links', async () => {
      render(<Pagination aria-label="Pagination" page={6} pageCount={12} getHref={(page) => `#page-${page}`} />);
      await flush();

      await userEvent.click(getJump());
      await userEvent.keyboard('9{Enter}');

      expect(location.hash).toBe('#page-9');
    });

    it('keeps the field while the list re-renders around it', async () => {
      const { rerender } = render(<Pagination aria-label="Pagination" page={6} pageCount={12} onPageChange={() => {}} />);
      await flush();
      await userEvent.click(getJump());

      rerender(<Pagination aria-label="Pagination" page={6} pageCount={13} onPageChange={() => {}} />);
      await flush();

      expect(screen.getByRole('textbox', { name: 'Go to page' })).toHaveFocus();
    });
  });

  describe('hydration', () => {
    it('hydrates links without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });

    it('hydrates buttons without a mismatch', async () => {
      const onRecoverableError = vi.fn();

      await hydrate(<ResultsPages withResults />, { onRecoverableError });

      expect(onRecoverableError).not.toHaveBeenCalled();
    });
  });

  describe('development checks', () => {
    it('reports nothing for a pagination used as documented', async () => {
      render(<Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />);
      await flush();

      expect(getHost()).not.toHaveAttribute(ERROR);
    });

    it('reports a page past pageCount', async () => {
      render(<Pagination aria-label="Pagination" page={15} pageCount={12} getHref={getHref} />);
      await flush();

      expect(getHost().getAttribute(ERROR)).toContain('Page 15 is current, but there are 12 pages');
    });

    it('reports a pageCount below 1', async () => {
      render(<Pagination aria-label="Pagination" page={1} pageCount={0} getHref={getHref} />);
      await flush();

      expect(getHost().getAttribute(ERROR)).toContain('page-count is 0');
    });
  });
});
