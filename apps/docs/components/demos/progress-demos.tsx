'use client';

import { Progress } from '@artui/registry';
import { useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

function uploadFile(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 600));
}

export function ProgressUsageDemo() {
  const [done, setDone] = useState(0);

  async function handleUpload() {
    for (let count = 0; count <= 8; count += 1) {
      if (count > 0) await uploadFile();
      setDone(count);
    }
  }

  return (
    <div className="grid w-full max-w-sm gap-3 justify-items-start">
      <button type="button" className={BUTTON_CLASS} onClick={handleUpload}>
        Upload 8 files
      </button>
      <div className="w-full">
        <Progress label="Uploading files" value={done} max={8} valueText={`${done} of 8 files`} />
      </div>
    </div>
  );
}

export function ProgressRegionDemo() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Progress label="Loading results" region="results" />
      <section id="results" aria-label="Results" />
    </div>
  );
}
