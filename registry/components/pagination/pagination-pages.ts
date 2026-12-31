/**
 * Which page numbers a pagination shows, and the names it gives them. Shared
 * by the element and its React and Vue layers, so the server HTML and what
 * the element writes agree.
 */

/** A page number, or a gap standing for the pages left out. */
export type PageItem = number | 'gap';

export interface PageRange {
  /** The page shown, from 1. */
  page: number;
  pageCount: number;
  /** Pages on each side of the current one. Default 1. */
  siblingCount?: number;
  /** Pages at the start and at the end. Default 1. */
  boundaryCount?: number;
}

/**
 * How much of the row shows. `full`: every item. `compact`: the pages around
 * the current one give way to a gap. `minimal`: the current page alone.
 * Previous and Next always show.
 */
export type PageFit = 'full' | 'compact' | 'minimal';

/** For one item of the full list: the fit from which it is hidden, and whether it shows "…" in `compact`. */
export interface ItemDrop {
  /** `compact`: hidden in compact and minimal. `minimal`: hidden in minimal only. null: the current page, always shown. */
  drop: 'compact' | 'minimal' | null;
  /** Shows "…" in compact, standing in for the hidden pages next to it. */
  isGapMark: boolean;
}

export const DEFAULT_PAGE_LABEL = 'Page {page}';

/** Name of a "…" button and of the field it opens. */
export const DEFAULT_JUMP_LABEL = 'Go to page';

/**
 * The items between Previous and Next: the first and last pages, the pages
 * around the current one, and a gap for each run of pages left out. Every
 * page of one list gets as many items, so Previous and Next never move as
 * the reader pages: near an end, more pages show on that side instead of a
 * gap. A gap that would hide a single page shows that page, which takes the
 * same room and says more. A page outside 1..pageCount gets only itself, so
 * the element can report it.
 */
export function getPageItems({ page, pageCount, siblingCount = 1, boundaryCount = 1 }: PageRange): PageItem[] {
  if (page < 1 || page > pageCount) return [page];

  const startPages = getRange(1, Math.min(boundaryCount, pageCount));
  const endPages = getRange(Math.max(pageCount - boundaryCount + 1, boundaryCount + 1), pageCount);
  const lastMiddle = endPages.length > 0 ? (endPages[0] as number) - 2 : pageCount - 1;
  // The run around the current page slides to stay its full length near the ends.
  const siblingsStart = Math.max(
    Math.min(page - siblingCount, pageCount - boundaryCount - siblingCount * 2 - 1),
    boundaryCount + 2,
  );
  const siblingsEnd = Math.min(Math.max(page + siblingCount, boundaryCount + siblingCount * 2 + 2), lastMiddle);

  const items: PageItem[] = [...startPages];
  if (siblingsStart > boundaryCount + 2) items.push('gap');
  else if (boundaryCount + 1 < pageCount - boundaryCount) items.push(boundaryCount + 1);
  items.push(...getRange(siblingsStart, siblingsEnd));
  if (siblingsEnd < pageCount - boundaryCount - 1) items.push('gap');
  else if (pageCount - boundaryCount > boundaryCount) items.push(pageCount - boundaryCount);
  items.push(...endPages);
  return items;
}

/**
 * Which items of a full list give way when the row does not fit. The compact
 * row shows what getPageItems shows with no siblings, so it too keeps its
 * length on every page; each run of hidden pages shows as one "…", the gap
 * already in it or else its first item. Works on any list, hand-written
 * ones included.
 */
export function getItemDrops(items: PageItem[], page: number, pageCount: number): ItemDrop[] {
  const hasEnds = items[0] === 1 && items[items.length - 1] === pageCount;
  const kept = new Set(getPageItems({ page, pageCount, siblingCount: 0, boundaryCount: hasEnds ? 1 : 0 }));
  const drops: ItemDrop[] = items.map((item) => ({
    drop: item === page ? null : kept.has(item) && item !== 'gap' ? 'minimal' : 'compact',
    isGapMark: false,
  }));

  let start = 0;
  while (start < items.length) {
    if (drops[start]?.drop !== 'compact') {
      start += 1;
      continue;
    }
    let end = start;
    while (drops[end + 1]?.drop === 'compact') end += 1;
    const run = items.slice(start, end + 1);
    const gapIndex = run.indexOf('gap');
    const stand = drops[start + Math.max(gapIndex, 0)] as ItemDrop;
    stand.drop = 'minimal';
    // A single hidden page shows itself: "…" would take the same room and say less.
    stand.isGapMark = gapIndex === -1 && run.length > 1;
    start = end + 1;
  }
  return drops;
}

/** The data-drop and data-gap attributes of an item, as the element writes them, for the layers to render. */
export function toDropAttributes({ drop, isGapMark }: ItemDrop): Record<string, string> {
  const attributes: Record<string, string> = {};
  if (drop) attributes['data-drop'] = drop;
  if (isGapMark) attributes['data-gap'] = '';
  return attributes;
}

/** The whole numbers from start to end, both included; empty when end is before start. */
function getRange(start: number, end: number): number[] {
  return Array.from({ length: Math.max(0, end - start + 1) }, (_, index) => start + index);
}

/** Writes the page and the count into a pattern such as "Page {page}" or "Page {page} of {count}". */
export function fillPagePattern(pattern: string, page: number, count: number): string {
  return pattern.replaceAll('{page}', String(page)).replaceAll('{count}', String(count));
}
