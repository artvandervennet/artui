/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from 'react';

import { Pagination } from '../../../components/pagination/react/pagination';

const getHref = (page: number): string => `?page=${page}`;
const noop = (_page: number): void => {};
const translated: string = 'Pagina {page}';

export function ValidUses(): ReactNode {
  return (
    <>
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} />
      <Pagination aria-labelledby="pages-title" page={4} pageCount={12} getHref={getHref} />
      <Pagination aria-label="Pagination" page={4} pageCount={12} onPageChange={noop} />
      <Pagination aria-label="Pagination" page={4} pageCount={12} onPageChange={noop} results="results" />
      <Pagination
        aria-label="Paginering"
        page={4}
        pageCount={12}
        siblingCount={2}
        boundaryCount={0}
        getHref={getHref}
        previousLabel="Vorige"
        nextLabel="Volgende"
        pageLabel="Pagina {page}"
        jumpLabel="Ga naar pagina"
        className="results-pages"
      />
      <Pagination aria-label="Paginering" page={4} pageCount={12} getHref={getHref} pageLabel={translated} />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a pagination needs a name: aria-label or aria-labelledby */}
      <Pagination page={4} pageCount={12} getHref={getHref} />

      {/* @ts-expect-error aria-label and aria-labelledby together: keep one */}
      <Pagination aria-label="Pagination" aria-labelledby="pages-title" page={4} pageCount={12} getHref={getHref} />

      {/* @ts-expect-error an empty name says nothing */}
      <Pagination aria-label="" page={4} pageCount={12} getHref={getHref} />

      {/* @ts-expect-error "Navigation" repeats the role screen readers already announce */}
      <Pagination aria-label="Navigation" page={4} pageCount={12} getHref={getHref} />

      {/* @ts-expect-error links or buttons: getHref or onPageChange is required */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} />

      {/* @ts-expect-error links or buttons, not both */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} onPageChange={noop} />

      {/* @ts-expect-error links move focus to the new page themselves: results is for buttons */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} results="results" />

      {/* @ts-expect-error page is required */}
      <Pagination aria-label="Pagination" pageCount={12} getHref={getHref} />

      {/* @ts-expect-error pageCount is required */}
      <Pagination aria-label="Pagination" page={4} getHref={getHref} />

      {/* @ts-expect-error every page would get the same name without {page} */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} pageLabel="Go to page" />

      {/* @ts-expect-error the numbers never fold into a status: statusLabel is gone */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} statusLabel="Page {page} of {count}" />

      {/* @ts-expect-error Previous is an icon: an empty previousLabel leaves it without a name */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} previousLabel="" />

      {/* @ts-expect-error "…" says nothing: an empty jumpLabel leaves its button without a name */}
      <Pagination aria-label="Pagination" page={4} pageCount={12} getHref={getHref} jumpLabel="" />
    </>
  );
}
