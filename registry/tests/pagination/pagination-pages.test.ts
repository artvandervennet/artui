import { describe, expect, it } from 'vitest';

import { fillPagePattern, getItemDrops, getPageItems } from '../../components/pagination/pagination-pages';

import type { PageFit, PageItem } from '../../components/pagination/pagination-pages';

/** The items a fit shows, with "…" where an item stands in for hidden pages. */
function getShown(items: PageItem[], page: number, pageCount: number, fit: PageFit): string[] {
  const drops = getItemDrops(items, page, pageCount);
  return items.flatMap((item, index) => {
    const { drop, isGapMark } = drops[index] as (typeof drops)[number];
    if (fit === 'minimal' && drop !== null) return [];
    if (fit === 'compact' && drop === 'compact') return [];
    return [fit === 'compact' && isGapMark ? '…' : item === 'gap' ? '…' : String(item)];
  });
}

describe('getPageItems', () => {
  it('lists every page when they all fit', () => {
    expect(getPageItems({ page: 2, pageCount: 5 })).toEqual([1, 2, 3, 4, 5]);
  });

  it('shows the one page of a single-page list', () => {
    expect(getPageItems({ page: 1, pageCount: 1 })).toEqual([1]);
  });

  it('shows more pages after the first page, so the list keeps its length', () => {
    expect(getPageItems({ page: 1, pageCount: 12 })).toEqual([1, 2, 3, 4, 5, 'gap', 12]);
  });

  it('shows more pages before the last page, so the list keeps its length', () => {
    expect(getPageItems({ page: 12, pageCount: 12 })).toEqual([1, 'gap', 8, 9, 10, 11, 12]);
  });

  it('puts a gap on both sides of a page in the middle', () => {
    expect(getPageItems({ page: 6, pageCount: 12 })).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
  });

  it('shows the page itself where a gap would hide only one page', () => {
    expect(getPageItems({ page: 4, pageCount: 12 })).toEqual([1, 2, 3, 4, 5, 'gap', 12]);
  });

  it('shows more neighbours with a larger siblingCount', () => {
    expect(getPageItems({ page: 6, pageCount: 12, siblingCount: 2 })).toEqual([1, 'gap', 4, 5, 6, 7, 8, 'gap', 12]);
  });

  it('shows only the current page between the gaps with siblingCount 0', () => {
    expect(getPageItems({ page: 6, pageCount: 12, siblingCount: 0 })).toEqual([1, 'gap', 6, 'gap', 12]);
  });

  it('shows more pages at each end with a larger boundaryCount', () => {
    expect(getPageItems({ page: 6, pageCount: 12, boundaryCount: 2 })).toEqual([1, 2, 'gap', 5, 6, 7, 'gap', 11, 12]);
  });

  it('leaves the ends out with boundaryCount 0', () => {
    expect(getPageItems({ page: 6, pageCount: 12, boundaryCount: 0 })).toEqual(['gap', 5, 6, 7, 'gap']);
  });

  it('shows page 1 instead of a gap before page 2 with boundaryCount 0', () => {
    expect(getPageItems({ page: 1, pageCount: 12, boundaryCount: 0 })).toEqual([1, 2, 3, 4, 'gap']);
  });

  // Previous and Next must not move as the reader pages: as many items on
  // every page of the same list.
  it.each([1, 2, 5, 6, 7, 8, 9, 12, 30, 250])('gives as many items on every page of %i pages', (pageCount) => {
    const lengths = Array.from({ length: pageCount }, (_, index) => getPageItems({ page: index + 1, pageCount }).length);

    expect(new Set(lengths).size).toBe(1);
  });

  it.each([
    [0, 0],
    [0, 2],
    [2, 0],
    [2, 2],
  ])('gives as many items on every page with siblingCount %i and boundaryCount %i', (siblingCount, boundaryCount) => {
    const lengths = Array.from(
      { length: 40 },
      (_, index) => getPageItems({ page: index + 1, pageCount: 40, siblingCount, boundaryCount }).length,
    );

    expect(new Set(lengths).size).toBe(1);
  });

  it.each([1, 2, 7, 12, 250])('keeps the current page among the items on every page of %i pages', (pageCount) => {
    const missing = Array.from({ length: pageCount }, (_, index) => index + 1).filter(
      (page) => !getPageItems({ page, pageCount, siblingCount: 0, boundaryCount: 0 }).includes(page),
    );

    expect(missing).toEqual([]);
  });

  it('gives a page past the last only itself, for the element to report', () => {
    expect(getPageItems({ page: 15, pageCount: 12 })).toEqual([15]);
  });

  it('gives a page before the first only itself, for the element to report', () => {
    expect(getPageItems({ page: 0, pageCount: 12 })).toEqual([0]);
  });
});

describe('getItemDrops', () => {
  it('drops the pages around the current one first', () => {
    const items = getPageItems({ page: 7, pageCount: 12 });

    expect(getShown(items, 7, 12, 'compact')).toEqual(['1', '…', '7', '…', '12']);
  });

  it('stands the first of the hidden pages in for them where no gap does', () => {
    const items = getPageItems({ page: 4, pageCount: 12 });

    expect(getShown(items, 4, 12, 'compact')).toEqual(['1', '…', '4', '…', '12']);
  });

  it('keeps more pages near the start, so the compact row keeps its length', () => {
    const items = getPageItems({ page: 1, pageCount: 12 });

    expect(getShown(items, 1, 12, 'compact')).toEqual(['1', '2', '3', '…', '12']);
  });

  it('keeps more pages near the end, so the compact row keeps its length', () => {
    const items = getPageItems({ page: 12, pageCount: 12 });

    expect(getShown(items, 12, 12, 'compact')).toEqual(['1', '…', '10', '11', '12']);
  });

  it('keeps only the current page when the row is smallest', () => {
    const items = getPageItems({ page: 7, pageCount: 12 });

    expect(getShown(items, 7, 12, 'minimal')).toEqual(['7']);
  });

  it('shows every item when the row fits', () => {
    const items = getPageItems({ page: 7, pageCount: 12 });

    expect(getShown(items, 7, 12, 'full')).toEqual(['1', '…', '6', '7', '8', '…', '12']);
  });

  it('drops pages around the current one without boundaries too', () => {
    const items = getPageItems({ page: 7, pageCount: 12, boundaryCount: 0 });

    expect(getShown(items, 7, 12, 'compact')).toEqual(['…', '7', '…']);
  });

  it.each([5, 7, 9, 12, 30, 250])('gives as many compact items on every page of %i pages', (pageCount) => {
    const lengths = Array.from({ length: pageCount }, (_, index) => {
      const page = index + 1;
      return getShown(getPageItems({ page, pageCount, siblingCount: 2, boundaryCount: 2 }), page, pageCount, 'compact').length;
    });

    expect(new Set(lengths).size).toBe(1);
  });
});

describe('fillPagePattern', () => {
  it('fills in the page', () => {
    expect(fillPagePattern('Pagina {page}', 4, 12)).toBe('Pagina 4');
  });

  it('fills in the page and the count', () => {
    expect(fillPagePattern('Page {page} of {count}', 4, 12)).toBe('Page 4 of 12');
  });
});
