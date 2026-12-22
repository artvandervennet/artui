import { useEffect, useState } from 'react';

import { Progress } from '@/components/ui/react/progress';

export function Upload() {
  const [done, setDone] = useState<number | null>(null);
  const isRunning = done !== null && done < 8;

  // A stand-in for an upload: one file every 600 ms.
  useEffect(() => {
    if (!isRunning) return;
    const timer = setInterval(() => setDone((count) => Math.min((count ?? 0) + 1, 8)), 600);
    return () => clearInterval(timer);
  }, [isRunning]);

  return (
    <>
      <button type="button" onClick={() => setDone(0)}>
        Upload 8 files
      </button>
      {done !== null && <UploadProgress done={done} />}
    </>
  );
}

export function UploadProgress({ done }: { done: number }) {
  return <Progress label="Uploading files" value={done} max={8} valueText={`${done} of 8 files`} />;
}
