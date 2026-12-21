'use client';

import { Progress } from '@artui/registry';
import { useEffect, useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';
const FILE_COUNT = 8;
const RESULTS = ['Oak table', 'Walnut chair', 'Linen lamp', 'Wool rug'];

export function ProgressUsageDemo() {
  const [done, setDone] = useState<number | null>(null);
  const isRunning = done !== null && done < FILE_COUNT;

  // The demo's stand-in for an upload: one file every 600 ms.
  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(
      () => setDone((count) => Math.min((count ?? 0) + 1, FILE_COUNT)),
      600,
    );
    return () => clearInterval(timer);
  }, [isRunning]);

  return (
    <div className="grid w-full max-w-sm gap-3 justify-items-start">
      <button type="button" className={BUTTON_CLASS} onClick={() => setDone(0)}>
        Upload 8 files
      </button>
      {done !== null && (
        <div className="w-full">
          <Progress
            label="Uploading files"
            value={done}
            max={FILE_COUNT}
            valueText={`${done} of ${FILE_COUNT} files`}
          />
        </div>
      )}
    </div>
  );
}

export function ProgressRegionDemo() {
  const [loaded, setLoaded] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // The demo's stand-in for a search: half a second before the size is
  // known, then one result every 500 ms.
  useEffect(() => {
    if (!isLoading) return;
    if (loaded === RESULTS.length) {
      setIsLoading(false);
      return;
    }
    const timer = setTimeout(() => setLoaded((count) => (count ?? -1) + 1), 500);
    return () => clearTimeout(timer);
  }, [isLoading, loaded]);

  function handleLoad() {
    setLoaded(null);
    setIsLoading(true);
  }

  return (
    <div className="grid w-full max-w-sm gap-3 justify-items-start">
      <button type="button" className={BUTTON_CLASS} onClick={handleLoad}>
        Load results
      </button>
      {/* Kept after completion: removed at once, it takes the announcement with it. */}
      {(isLoading || loaded !== null) && (
        <div className="w-full">
          <Progress
            label="Loading results"
            value={loaded}
            max={RESULTS.length}
            region="demo-results"
          />
        </div>
      )}
      <section id="demo-results" aria-label="Results" className="w-full">
        <ul className="m-0 grid gap-1 p-0 list-none">
          {RESULTS.slice(0, loaded ?? 0).map((result) => (
            <li key={result}>{result}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
