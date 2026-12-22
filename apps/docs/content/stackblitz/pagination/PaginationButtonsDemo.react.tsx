import { useState } from 'react';

import { Pagination } from '@/components/ui/react/pagination';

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

export function Painters() {
  const [page, setPage] = useState(1);

  return (
    <>
      <h2 id="results">Painters, page {page} of 4</h2>
      <ul>
        {PAINTERS.slice((page - 1) * 3, page * 3).map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      <Pagination aria-label="Pagination" page={page} pageCount={4} onPageChange={setPage} results="results" />
    </>
  );
}
