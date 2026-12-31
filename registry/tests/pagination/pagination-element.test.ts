import { screen } from '@testing-library/dom';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import '../../components/pagination/pagination-element';
import { flush, mount } from '../helpers';

const ERROR = 'data-artui-error';

/** Page 4 of 12 as links, the way a server renders it: Previous, the list of pages, Next. */
const LINKS = `<a href="?page=3" rel="prev" aria-label="Previous page"></a>
<ul>
  <li><a href="?page=1">1</a></li>
  <li>…</li>
  <li><a href="?page=3">3</a></li>
  <li><a href="?page=4" aria-current="page">4</a></li>
  <li><a href="?page=5">5</a></li>
  <li>…</li>
  <li><a href="?page=12">12</a></li>
</ul>
<a href="?page=5" rel="next" aria-label="Next page"></a>`;

/** Page 4 of 12 as buttons, for a list that updates in place. */
const BUTTONS = `<button type="button" aria-label="Previous page"></button>
<ul>
  <li><button type="button">1</button></li>
  <li>…</li>
  <li><button type="button">3</button></li>
  <li><button type="button" aria-current="page">4</button></li>
  <li><button type="button">5</button></li>
  <li>…</li>
  <li><button type="button">12</button></li>
</ul>
<button type="button" aria-label="Next page"></button>`;

/** Page 1 of 3 as buttons: Previous leads nowhere. */
const FIRST_BUTTONS = `<button type="button" aria-disabled="true" aria-label="Previous page"></button>
<ul>
  <li><button type="button" aria-current="page">1</button></li>
  <li><button type="button">2</button></li>
  <li><button type="button">3</button></li>
</ul>
<button type="button" aria-label="Next page"></button>`;

/** Page 1 of 3 as links: an empty span holds Previous's place. */
const FIRST_LINKS = `<span aria-hidden="true"></span>
<ul>
  <li><a href="?page=1" aria-current="page">1</a></li>
  <li><a href="?page=2">2</a></li>
  <li><a href="?page=3">3</a></li>
</ul>
<a href="?page=2" rel="next" aria-label="Next page"></a>`;

const RESULTS = '<h2 id="results">Results</h2><button type="button" id="elsewhere">Elsewhere</button>';

interface PageParts {
  host?: string;
  nav?: string;
  list?: string;
}

function page({ host = '', nav = 'aria-label="Pagination"', list = LINKS }: PageParts = {}): string {
  return `<artui-pagination ${host}><nav ${nav}>${list}</nav></artui-pagination>`;
}

function getHost(): HTMLElement {
  return document.querySelector('artui-pagination') as HTMLElement;
}

function getItem(text: string): HTMLElement {
  return screen.getByText(text, { selector: 'a, button' }).parentElement as HTMLElement;
}

function recordPages(): number[] {
  const pages: number[] = [];
  getHost().addEventListener('artui-page-change', (event) => pages.push((event as CustomEvent<{ page: number }>).detail.page));
  return pages;
}

describe('<artui-pagination>', () => {
  let errorSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
  });

  afterEach(() => {
    errorSpy.mockRestore();
    warnSpy.mockRestore();
    vi.unstubAllGlobals();
    history.replaceState(null, '', location.pathname);
    document.body.innerHTML = '';
  });

  describe('names', () => {
    it('names a page link "Page" and its number', async () => {
      await mount(page(), 'artui-pagination');

      expect(screen.getByRole('link', { name: 'Page 3' })).toHaveTextContent('3');
    });

    it('names a page from the page-label pattern', async () => {
      await mount(page({ host: 'page-label="Pagina {page}"' }), 'artui-pagination');

      expect(screen.getByRole('link', { name: 'Pagina 3' })).toBeInTheDocument();
    });

    it('keeps a name the author wrote', async () => {
      await mount(page({ list: LINKS.replace('>3<', ' aria-label="Third page, 3">3<') }), 'artui-pagination');

      expect(screen.getByRole('link', { name: 'Third page, 3' })).toBeInTheDocument();
    });

    it('renames its own names when page-label changes', async () => {
      await mount(page(), 'artui-pagination');

      getHost().setAttribute('page-label', 'Seite {page}');
      await flush();

      expect(screen.getByRole('link', { name: 'Seite 3' })).toBeInTheDocument();
    });

    it('keeps the name the author gave Previous', async () => {
      await mount(page(), 'artui-pagination');

      expect(screen.getByRole('link', { name: 'Previous page' })).toBeInTheDocument();
    });
  });

  describe('marks', () => {
    it('marks the item of a page with its number', async () => {
      await mount(page(), 'artui-pagination');

      expect(getItem('3')).toHaveAttribute('data-page', '3');
    });

    it('writes how many digits the last page has, so every slot is as wide', async () => {
      await mount(page(), 'artui-pagination');

      expect(getHost()).toHaveAttribute('data-digits', '2');
    });

    it('counts the digits of page-count when it is set', async () => {
      await mount(page({ host: 'page-count="250"' }), 'artui-pagination');

      expect(getHost()).toHaveAttribute('data-digits', '3');
    });
  });

  describe('fitting one row', () => {
    /** jsdom lays nothing out: the list needs `needed[fit]` pixels and gets `available`. */
    async function layOut(needed: Record<'full' | 'compact' | 'minimal', number>, available: number): Promise<void> {
      const list = getHost().querySelector('ul') as HTMLElement;
      const getNeeded = (): number => needed[(getHost().getAttribute('data-fit') ?? 'full') as 'full'];
      Object.defineProperty(list, 'scrollWidth', { configurable: true, get: getNeeded });
      Object.defineProperty(list, 'clientWidth', { configurable: true, get: () => Math.min(available, getNeeded()) });
      getHost().setAttribute('page-count', '12');
      await flush();
    }

    const NEEDED = { full: 340, compact: 240, minimal: 44 };

    it('shows every page while the row fits', async () => {
      await mount(page(), 'artui-pagination');

      await layOut(NEEDED, 400);

      expect(getHost()).not.toHaveAttribute('data-fit');
    });

    it('drops the pages around the current one when the row does not fit', async () => {
      await mount(page(), 'artui-pagination');

      await layOut(NEEDED, 300);

      expect(getHost()).toHaveAttribute('data-fit', 'compact');
    });

    it('keeps only the current page when the compact row does not fit either', async () => {
      await mount(page(), 'artui-pagination');

      await layOut(NEEDED, 200);

      expect(getHost()).toHaveAttribute('data-fit', 'minimal');
    });

    it('shows every page again once the row fits', async () => {
      await mount(page(), 'artui-pagination');
      await layOut(NEEDED, 200);

      await layOut(NEEDED, 400);

      expect(getHost()).not.toHaveAttribute('data-fit');
    });

    it('marks a page next to the current one to give way first', async () => {
      await mount(page(), 'artui-pagination');

      expect(getItem('3')).toHaveAttribute('data-drop', 'compact');
    });

    it('marks the first page to give way only in the smallest row', async () => {
      await mount(page(), 'artui-pagination');

      expect(getItem('1')).toHaveAttribute('data-drop', 'minimal');
    });

    it('never marks the current page to give way', async () => {
      await mount(page(), 'artui-pagination');

      expect(getItem('4')).not.toHaveAttribute('data-drop');
    });

    it('marks the first of hidden pages with no gap beside them to show "…"', async () => {
      const list = LINKS.replace('<li>…</li>', '<li><a href="?page=2">2</a></li>');
      await mount(page({ list }), 'artui-pagination');

      expect(getItem('2')).toHaveAttribute('data-gap');
    });

    it('starts without measuring where there is no ResizeObserver', async () => {
      vi.stubGlobal('ResizeObserver', undefined);

      const host = await mount(page(), 'artui-pagination');

      expect(host).not.toHaveAttribute(ERROR);
    });
  });

  describe('buttons', () => {
    it('fires artui-page-change with the page pressed', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));

      expect(pages).toEqual([5]);
    });

    it('fires the page after the current one for Next', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await userEvent.click(screen.getByRole('button', { name: 'Next page' }));

      expect(pages).toEqual([5]);
    });

    it('fires the page before the current one for Previous', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));

      expect(pages).toEqual([3]);
    });

    it('fires nothing for the current page', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await userEvent.click(screen.getByRole('button', { name: 'Page 4' }));

      expect(pages).toEqual([]);
    });

    it('fires nothing for a button marked aria-disabled', async () => {
      await mount(page({ list: FIRST_BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));

      expect(pages).toEqual([]);
    });

    it('keeps a press on a button marked aria-disabled from the app', async () => {
      await mount(page({ list: FIRST_BUTTONS }), 'artui-pagination');
      const handleClick = vi.fn();
      screen.getByRole('button', { name: 'Previous page' }).addEventListener('click', handleClick);

      await userEvent.click(screen.getByRole('button', { name: 'Previous page' }));

      expect(handleClick).not.toHaveBeenCalled();
    });

    it('fires nothing for a link', async () => {
      await mount(page(), 'artui-pagination');
      const pages = recordPages();
      screen.getByRole('link', { name: 'Page 5' }).addEventListener('click', (event) => event.preventDefault());

      await userEvent.click(screen.getByRole('link', { name: 'Page 5' }));

      expect(pages).toEqual([]);
    });

    it('gives focus back to the current page when the pressed button is removed', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      getHost().addEventListener('artui-page-change', () => {
        getHost().querySelector('nav')!.innerHTML = BUTTONS.replace(' aria-current="page"', '').replace(
          '>5<',
          ' aria-current="page">5<',
        );
      });

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));
      await flush();

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveFocus();
    });

    it('leaves focus alone when the reader had left the list before it was rewritten', async () => {
      await mount(`${page({ list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      screen.getByRole('button', { name: 'Page 5' }).focus();
      screen.getByRole('button', { name: 'Page 5' }).blur();
      await flush();

      getHost().querySelector('nav')!.innerHTML = BUTTONS;
      await flush();

      expect(document.body).toHaveFocus();
    });
  });

  describe('results', () => {
    it('focuses the results once they change after a page change', async () => {
      await mount(`${page({ host: 'results="results"', list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      getHost().addEventListener('artui-page-change', () => {
        setTimeout(() => (document.getElementById('results')!.textContent = 'Results, page 5'));
      });

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));
      await flush();

      expect(document.getElementById('results')).toHaveFocus();
    });

    it('lets the results take focus from script only', async () => {
      await mount(`${page({ host: 'results="results"', list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      getHost().addEventListener('artui-page-change', () => {
        document.getElementById('results')!.textContent = 'Results, page 5';
      });

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));
      await flush();

      expect(document.getElementById('results')).toHaveAttribute('tabindex', '-1');
    });

    it('leaves focus on the button while the results have not changed', async () => {
      await mount(`${page({ host: 'results="results"', list: BUTTONS })}${RESULTS}`, 'artui-pagination');

      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));
      await flush();

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveFocus();
    });

    it('leaves focus alone when the reader moved on before the results changed', async () => {
      await mount(`${page({ host: 'results="results"', list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      await userEvent.click(screen.getByRole('button', { name: 'Page 5' }));

      await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
      document.getElementById('results')!.textContent = 'Results, page 5';
      await flush();

      expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    });
  });

  describe('going to a typed page', () => {
    function getJump(): HTMLElement {
      return screen.getAllByRole('button', { name: 'Go to page' })[0] as HTMLElement;
    }

    /** Presses the first "…" and types into the field it opens. */
    async function typePage(keys: string): Promise<void> {
      await userEvent.click(getJump());
      await userEvent.keyboard(keys);
    }

    /** The app's part: the page asked for becomes the current one. */
    function takePageChanges(): void {
      getHost().addEventListener('artui-page-change', (event) => {
        const target = String((event as CustomEvent<{ page: number }>).detail.page);
        screen.getByRole('button', { current: 'page' }).removeAttribute('aria-current');
        screen.getByText(target, { selector: 'button' }).setAttribute('aria-current', 'page');
      });
    }

    it('makes each gap between buttons a button named "Go to page"', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      expect(screen.getAllByRole('button', { name: 'Go to page' })).toHaveLength(2);
    });

    it('keeps the "…" of the gap as the text of its button', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      expect(getJump()).toHaveTextContent('…');
    });

    it('names the "…" button from jump-label', async () => {
      await mount(page({ host: 'jump-label="Ga naar pagina"', list: BUTTONS }), 'artui-pagination');

      expect(screen.getAllByRole('button', { name: 'Ga naar pagina' })).toHaveLength(2);
    });

    it('leaves a gap between links as text, for want of the URL of a page it does not show', async () => {
      await mount(page(), 'artui-pagination');

      expect(screen.queryByRole('button', { name: 'Go to page' })).toBeNull();
    });

    it('makes a gap between links a button when page-href gives the URL of any page', async () => {
      await mount(page({ host: 'page-href="?page={page}"' }), 'artui-pagination');

      expect(screen.getAllByRole('button', { name: 'Go to page' })).toHaveLength(2);
    });

    it('gives a page that stands for hidden pages in a compact row a "…" button', async () => {
      const list = BUTTONS.replace('<li>…</li>', '<li><button type="button">2</button></li>');
      await mount(page({ list }), 'artui-pagination');

      expect(getItem('2')).toContainElement(getJump());
    });

    it('puts a field in the place of the "…" pressed, and focuses it', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await userEvent.click(getJump());

      expect(screen.getByRole('textbox', { name: 'Go to page' })).toHaveFocus();
    });

    it('shows the range of pages in the field', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await userEvent.click(getJump());

      expect(screen.getByRole('textbox')).toHaveAttribute('placeholder', '1–12');
    });

    it('takes digits only', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await typePage('a7-');

      expect(screen.getByRole('textbox')).toHaveValue('7');
    });

    it('fires artui-page-change with the page typed on Enter', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await typePage('9{Enter}');

      expect(pages).toEqual([9]);
    });

    it('goes to the last page for a number past it', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await typePage('40{Enter}');

      expect(pages).toEqual([12]);
    });

    it('goes to the first page for 0', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await typePage('0{Enter}');

      expect(pages).toEqual([1]);
    });

    it('fires nothing for the current page', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await typePage('4{Enter}');

      expect(pages).toEqual([]);
    });

    it('fires nothing for an empty field', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await typePage('{Enter}');

      expect(pages).toEqual([]);
    });

    it('takes the field away on Enter', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await typePage('9{Enter}');

      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('takes the field away on Escape', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await typePage('9{Escape}');

      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('returns focus to the "…" on Escape', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await typePage('9{Escape}');

      expect(getJump()).toHaveFocus();
    });

    it('fires nothing on Escape', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      const pages = recordPages();

      await typePage('9{Escape}');

      expect(pages).toEqual([]);
    });

    it('takes the field away when focus leaves it', async () => {
      await mount(`${page({ list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      await typePage('9');

      await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));

      expect(screen.queryByRole('textbox')).toBeNull();
    });

    it('fires nothing when focus leaves the field', async () => {
      await mount(`${page({ list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      const pages = recordPages();
      await typePage('9');

      await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));

      expect(pages).toEqual([]);
    });

    it('leaves focus where the reader put it after leaving the field', async () => {
      await mount(`${page({ list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      await typePage('9');

      await userEvent.click(screen.getByRole('button', { name: 'Elsewhere' }));
      await flush();

      expect(screen.getByRole('button', { name: 'Elsewhere' })).toHaveFocus();
    });

    it('moves focus to the typed page once the list shows it as current', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      takePageChanges();

      await typePage('5{Enter}');
      await flush();

      expect(screen.getByRole('button', { name: 'Page 5' })).toHaveFocus();
    });

    it('moves focus to the current page when that is the page typed', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await typePage('4{Enter}');
      await flush();

      expect(screen.getByRole('button', { name: 'Page 4' })).toHaveFocus();
    });

    it('keeps focus on the "…" while the list has not taken the typed page', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');

      await typePage('5{Enter}');
      await flush();

      expect(getJump()).toHaveFocus();
    });

    it('moves focus to the results once they change after a typed page', async () => {
      await mount(`${page({ host: 'results="results"', list: BUTTONS })}${RESULTS}`, 'artui-pagination');
      takePageChanges();
      getHost().addEventListener('artui-page-change', () => {
        setTimeout(() => (document.getElementById('results')!.textContent = 'Results, page 5'));
      });

      await typePage('5{Enter}');
      await flush();

      expect(document.getElementById('results')).toHaveFocus();
    });

    it('goes to the URL page-href gives for the page typed between links', async () => {
      await mount(page({ host: 'page-href="#page-{page}"' }), 'artui-pagination');

      await typePage('9{Enter}');

      expect(location.hash).toBe('#page-9');
    });

    it('takes the field away when the row gets too narrow to show its "…"', async () => {
      await mount(page({ list: BUTTONS }), 'artui-pagination');
      await userEvent.click(getJump());
      const list = getHost().querySelector('ul') as HTMLElement;
      Object.defineProperty(list, 'scrollWidth', { configurable: true, get: () => 340 });
      Object.defineProperty(list, 'clientWidth', { configurable: true, get: () => 40 });

      getHost().setAttribute('page-count', '12');
      await flush();

      expect(screen.queryByRole('textbox')).toBeNull();
    });
  });

  describe('development checks', () => {
    it('reports nothing for links written as documented', async () => {
      const host = await mount(page(), 'artui-pagination');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports nothing for links on the first page with a placeholder for Previous', async () => {
      const host = await mount(page({ list: FIRST_LINKS }), 'artui-pagination');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports Previous inside the list of pages', async () => {
      const list = LINKS.replace('<a href="?page=3" rel="prev" aria-label="Previous page"></a>\n<ul>', '<ul><li><a href="?page=3" rel="prev" aria-label="Previous page"></a></li>');
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Put Previous and Next directly in the <nav>');
    });

    it('reports nothing for buttons written as documented', async () => {
      const host = await mount(page({ list: FIRST_BUTTONS }), 'artui-pagination');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a host without a <nav>', async () => {
      const host = await mount('<artui-pagination><ul><li><a href="?page=1" aria-current="page">1</a></li></ul></artui-pagination>', 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Put a <nav> directly inside <artui-pagination>');
    });

    it('reports a <nav> without a name', async () => {
      const host = await mount(page({ nav: '' }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('The <nav> has no accessible name');
    });

    it('reports a <nav> named after its role', async () => {
      const host = await mount(page({ nav: 'aria-label="Navigation"' }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('which screen readers already say as its role');
    });

    it('reports pages that are not in a list', async () => {
      const list = '<div><a href="?page=1" aria-current="page">1</a><a href="?page=2">2</a></div>';
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('The pages are not in a list');
    });

    it('reports a link without href', async () => {
      const host = await mount(page({ list: LINKS.replace('<a href="?page=3">', '<a>') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('A page link has no href');
    });

    it('reports links and buttons mixed in one list', async () => {
      const list = LINKS.replace('<a href="?page=3">3</a>', '<button type="button">3</button>');
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('mixes links and buttons');
    });

    it('reports a button without type="button"', async () => {
      const host = await mount(page({ list: BUTTONS.replace('<button type="button">3', '<button>3') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('has no type="button"');
    });

    it('reports a list without a current page', async () => {
      const host = await mount(page({ list: LINKS.replace(' aria-current="page"', '') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('No page is marked as current');
    });

    it('reports two current pages', async () => {
      const list = LINKS.replace('<a href="?page=5">', '<a href="?page=5" aria-current="page">');
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('2 pages are marked as current');
    });

    it('reports a current page marked with another value than "page"', async () => {
      const host = await mount(page({ list: LINKS.replace('aria-current="page"', 'aria-current="true"') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('aria-current="true"');
    });

    it('reports a current item that is not a page number', async () => {
      const list = LINKS.replace(' aria-current="page"', '').replace('rel="next"', 'rel="next" aria-current="page"');
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('is not a page number');
    });

    it('reports a page-count below 1', async () => {
      const host = await mount(page({ host: 'page-count="0"' }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('page-count is 0');
    });

    it('reports a current page past page-count', async () => {
      const host = await mount(page({ host: 'page-count="3"' }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Page 4 is current, but there are 3 pages');
    });

    it('reports a current page 0', async () => {
      const list = '<ul><li><a href="?page=0" aria-current="page">0</a></li></ul>';
      const host = await mount(page({ host: 'page-count="3"', list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Page 0 is current, but pages start at 1');
    });

    it('reports nothing for links with a page-href, whose gaps become buttons', async () => {
      const host = await mount(page({ host: 'page-href="?page={page}"' }), 'artui-pagination');

      expect(host).not.toHaveAttribute(ERROR);
    });

    it('reports a page-href without {page}', async () => {
      const host = await mount(page({ host: 'page-href="?page=1"' }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('page-href="?page=1" has no {page}');
    });

    it('reports a "…" button with an empty aria-label', async () => {
      const list = BUTTONS.replace('<li>…</li>', '<li><button type="button" data-jump aria-label="">…</button></li>');
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('A "…" button has an empty aria-label');
    });

    it('reports a page-label without {page}', async () => {
      const host = await mount(page({ host: 'page-label="Go to page"' }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('page-label="Go to page" has no {page}');
    });

    it('reports a page named without the number it shows', async () => {
      const host = await mount(page({ list: LINKS.replace('>3<', ' aria-label="Go">3<') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('is named "Go", which leaves out the 3 it shows');
    });

    it('reports a page named by its number alone', async () => {
      const host = await mount(page({ list: LINKS.replace('>3<', ' aria-label="3">3<') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('is named "3"');
    });

    it('reports a Previous link without an accessible name', async () => {
      const host = await mount(page({ list: LINKS.replace(' aria-label="Previous page"', '') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Previous has no accessible name');
    });

    it('reports a Next button without an accessible name', async () => {
      const host = await mount(page({ list: BUTTONS.replace(' aria-label="Next page"', '') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Next has no accessible name');
    });

    it('reports a link marked aria-disabled', async () => {
      const list = LINKS.replace('rel="next"', 'rel="next" aria-disabled="true"');
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('A link cannot be disabled');
    });

    it('reports a Previous link on the first page', async () => {
      const list = `<a href="?page=1" rel="prev" aria-label="Previous page"></a>
      <ul>
        <li><a href="?page=1" aria-current="page">1</a></li>
        <li><a href="?page=2">2</a></li>
      </ul>`;
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Replace the Previous link on the first page');
    });

    it('reports a Next link on the last page', async () => {
      const list = `<ul>
        <li><a href="?page=1">1</a></li>
        <li><a href="?page=2" aria-current="page">2</a></li>
      </ul>
      <a href="?page=2" rel="next" aria-label="Next page"></a>`;
      const host = await mount(page({ list }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Replace the Next link on the last page');
    });

    it('reports a Previous button that is not marked aria-disabled on the first page', async () => {
      const host = await mount(page({ list: FIRST_BUTTONS.replace(' aria-disabled="true"', '') }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('Mark Previous aria-disabled="true" on the first page');
    });

    it('reports a results attribute that points at no element', async () => {
      const host = await mount(page({ host: 'results="missing"', list: BUTTONS }), 'artui-pagination');

      expect(host.getAttribute(ERROR)).toContain('results="missing" points at no element');
    });

    it('warns about another navigation with the same name', async () => {
      await mount(`${page()}${page()}`, 'artui-pagination');

      expect(warnSpy).toHaveBeenCalledWith(expect.stringContaining('also named "Pagination"'));
    });
  });
});
