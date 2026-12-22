import { useEffect, useState } from 'react';

import { Progress } from '@/components/ui/react/progress';

const RESULTS = ['Oak table', 'Walnut chair', 'Linen lamp', 'Wool rug'];

export function Results() {
  const [loaded, setLoaded] = useState<number | null>(null);
  const total = RESULTS.length;

  // A stand-in for a search: half a second before the size is known, then one result every 500 ms.
  useEffect(() => {
    if (loaded === total) return;
    const timer = setTimeout(() => setLoaded((count) => (count ?? -1) + 1), 500);
    return () => clearTimeout(timer);
  }, [loaded, total]);

  return (
    <>
      <Progress label="Loading results" value={loaded} max={total} region="results" />
      <section id="results" aria-label="Results">
        <ul>
          {RESULTS.slice(0, loaded ?? 0).map((result) => (
            <li key={result}>{result}</li>
          ))}
        </ul>
      </section>
    </>
  );
}
