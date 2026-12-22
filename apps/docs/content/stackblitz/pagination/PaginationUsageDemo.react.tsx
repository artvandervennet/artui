import { Pagination } from '@/components/ui/react/pagination';

export function SearchResults() {
  const page = Number(new URLSearchParams(location.search).get('page') ?? 4);

  return (
    <>
      <p>
        Showing results {page * 10 - 9} to {page * 10}.
      </p>
      <ResultsPages page={page} />
    </>
  );
}

export function ResultsPages({ page }: { page: number }) {
  return <Pagination aria-label="Pagination" page={page} pageCount={12} getHref={(target) => `?page=${target}`} />;
}
