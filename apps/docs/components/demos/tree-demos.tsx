'use client';

import { Tree } from '@artui/registry';
import { useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

export function TreeUsageDemo() {
  return (
    <div className="w-full max-w-xs">
      <Tree aria-label="Project files">
        <Tree.Item value="src" label="src" defaultExpanded>
          <Tree.Item value="src/components" label="components">
            <Tree.Item value="src/components/button.tsx">button.tsx</Tree.Item>
            <Tree.Item value="src/components/dialog.tsx">dialog.tsx</Tree.Item>
          </Tree.Item>
          <Tree.Item value="src/index.ts">index.ts</Tree.Item>
        </Tree.Item>
        <Tree.Item value="package.json">package.json</Tree.Item>
        <Tree.Item value="README.md">README.md</Tree.Item>
      </Tree>
    </div>
  );
}

export function TreeSelectionDemo() {
  return (
    <div className="flex flex-wrap items-start justify-center gap-8">
      <Tree aria-label="Pick one file" selectionMode="single" defaultValue="src/index.ts">
        <Tree.Item value="src" label="src" defaultExpanded>
          <Tree.Item value="src/index.ts">index.ts</Tree.Item>
        </Tree.Item>
        <Tree.Item value="README.md">README.md</Tree.Item>
      </Tree>

      <Tree aria-label="Pick several files" selectionMode="multiple">
        <Tree.Item value="src" label="src" defaultExpanded>
          <Tree.Item value="src/index.ts">index.ts</Tree.Item>
        </Tree.Item>
        <Tree.Item value="README.md">README.md</Tree.Item>
      </Tree>
    </div>
  );
}

export function TreeControlledDemo() {
  const [expanded, setExpanded] = useState<string[]>(['src']);

  return (
    <div className="grid gap-3 w-full max-w-xs">
      <div>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => setExpanded(['src', 'src/components'])}
        >
          Expand all
        </button>
      </div>
      <Tree aria-label="Project files" expanded={expanded} onExpandedChange={setExpanded}>
        <Tree.Item value="src" label="src">
          <Tree.Item value="src/components" label="components">
            <Tree.Item value="src/components/button.tsx">button.tsx</Tree.Item>
          </Tree.Item>
        </Tree.Item>
      </Tree>
    </div>
  );
}
