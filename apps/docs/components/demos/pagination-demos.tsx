'use client';

import { Pagination } from '@artui/registry';
import { useState } from 'react';

export function PaginationUsageDemo() {
  return (
    <div className="w-full">
      <Pagination
        aria-label="Pagination"
        page={4}
        pageCount={12}
        getHref={(page) => `?page=${page}`}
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

  return (
    <div className="grid gap-3 w-full">
      <h2 id="results" className="m-0 text-base">
        Painters, page {page} of 4
      </h2>
      <ul className="m-0 ps-5 text-sm">
        {PAINTERS.slice((page - 1) * 3, page * 3).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <Pagination
        aria-label="Pagination"
        page={page}
        pageCount={4}
        onPageChange={setPage}
        results="results"
      />
    </div>
  );
}

export function PaginationTranslatedDemo() {
  return (
    <Pagination
      aria-label="Paginering"
      page={7}
      pageCount={12}
      getHref={(page) => `?pagina=${page}`}
      previousLabel="Vorige pagina"
      nextLabel="Volgende pagina"
      pageLabel="Pagina {page}"
      jumpLabel="Ga naar pagina"
    />
  );
}
