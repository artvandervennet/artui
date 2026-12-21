'use client';

import { Pagination } from '@artui/registry';
import { useEffect, useState } from 'react';

// Every demo names its pagination differently: two navs with one name on a
// page are two identical entries in a screen reader's landmark list, and the
// element warns about it.

const PAGE_COUNT = 12;

/** The current page from a hash such as #results-page-4, so the demo's links stay on this page. */
function useHashPage(prefix: string, fallback: number): number {
  const [page, setPage] = useState(fallback);
  useEffect(() => {
    function readHash(): void {
      const match = location.hash.match(new RegExp(`^#${prefix}-(\\d+)$`));
      if (match) setPage(Number(match[1]));
    }
    readHash();
    window.addEventListener('hashchange', readHash);
    return () => window.removeEventListener('hashchange', readHash);
  }, [prefix]);
  return page;
}

export function PaginationUsageDemo() {
  const page = useHashPage('results-page', 4);

  return (
    <div className="grid gap-3 w-full">
      <p className="m-0 text-sm text-fd-muted-foreground">
        Showing results {page * 10 - 9} to {page * 10}.
      </p>
      <Pagination
        aria-label="Results pages"
        page={page}
        pageCount={PAGE_COUNT}
        getHref={(target) => `#results-page-${target}`}
      />
    </div>
  );
}

const PAINTERS = [
  'Bruegel',
  'Van Eyck',
  'Rubens',
  'Memling',
  'Bosch',
  'Ensor',
  'Magritte',
  'Delvaux',
  'Permeke',
  'Van Dyck',
  'Jordaens',
  'Khnopff',
];

export function PaginationButtonsDemo() {
  const [page, setPage] = useState(1);
  const [shownPage, setShownPage] = useState(1);

  // A stand-in for fetching the page: the results change a moment after the press, and the
  // element moves focus to the heading once they do.
  function handlePageChange(next: number): void {
    setPage(next);
    setTimeout(() => setShownPage(next), 400);
  }

  return (
    <div className="grid gap-3 w-full">
      <h3 id="painters-results" className="m-0 text-base">
        Painters, page {shownPage} of 4
      </h3>
      <ul className="m-0 ps-5 text-sm">
        {PAINTERS.slice((shownPage - 1) * 3, shownPage * 3).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <Pagination
        aria-label="Painters pages"
        page={page}
        pageCount={4}
        onPageChange={handlePageChange}
        results="painters-results"
      />
    </div>
  );
}

export function PaginationTranslatedDemo() {
  const page = useHashPage('resultaten-pagina', 7);

  return (
    <Pagination
      aria-label="Paginering"
      page={page}
      pageCount={PAGE_COUNT}
      getHref={(target) => `#resultaten-pagina-${target}`}
      previousLabel="Vorige pagina"
      nextLabel="Volgende pagina"
      pageLabel="Pagina {page}"
    />
  );
}
