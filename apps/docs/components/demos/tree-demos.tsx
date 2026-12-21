'use client';

import { Tree } from '@artui/registry';
import { useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

function ProjectFiles() {
  return (
    <>
      <Tree.Item value="src" label="src" defaultExpanded>
        <Tree.Item value="src/components" label="components">
          <Tree.Item value="src/components/button.tsx">button.tsx</Tree.Item>
          <Tree.Item value="src/components/dialog.tsx">dialog.tsx</Tree.Item>
        </Tree.Item>
        <Tree.Item value="src/index.ts">index.ts</Tree.Item>
      </Tree.Item>
      <Tree.Item value="package.json">package.json</Tree.Item>
      <Tree.Item value="README.md">README.md</Tree.Item>
    </>
  );
}

export function TreeUsageDemo() {
  return (
    <div className="w-full max-w-xs">
      <Tree aria-label="Project files">
        <ProjectFiles />
      </Tree>
    </div>
  );
}

export function TreeSingleDemo() {
  const [file, setFile] = useState('src/index.ts');

  return (
    <div className="grid gap-3 w-full max-w-xs">
      <Tree aria-label="Project files" selectionMode="single" value={file} onValueChange={setFile}>
        <ProjectFiles />
      </Tree>
      <p className="m-0 text-sm opacity-75">Open: {file}</p>
    </div>
  );
}

export function TreeMultipleDemo() {
  const [files, setFiles] = useState<string[]>([]);

  return (
    <div className="grid gap-3 w-full max-w-xs">
      <Tree
        aria-label="Files to share"
        selectionMode="multiple"
        value={files}
        onValueChange={setFiles}
      >
        <ProjectFiles />
      </Tree>
      <p className="m-0 text-sm opacity-75">
        {files.length === 0
          ? 'No files selected.'
          : `${files.length} selected: ${files.join(', ')}`}
      </p>
    </div>
  );
}

const FOLDERS = ['src', 'src/components'];

export function TreeControlledDemo() {
  const [expanded, setExpanded] = useState<string[]>(['src']);

  return (
    <div className="grid gap-3 w-full max-w-xs">
      <div className="flex gap-2">
        <button type="button" className={BUTTON_CLASS} onClick={() => setExpanded(FOLDERS)}>
          Expand all
        </button>
        <button type="button" className={BUTTON_CLASS} onClick={() => setExpanded([])}>
          Collapse all
        </button>
      </div>
      <Tree aria-label="Project files" expanded={expanded} onExpandedChange={setExpanded}>
        <Tree.Item value="src" label="src">
          <Tree.Item value="src/components" label="components">
            <Tree.Item value="src/components/button.tsx">button.tsx</Tree.Item>
            <Tree.Item value="src/components/dialog.tsx">dialog.tsx</Tree.Item>
          </Tree.Item>
          <Tree.Item value="src/index.ts">index.ts</Tree.Item>
        </Tree.Item>
        <Tree.Item value="README.md">README.md</Tree.Item>
      </Tree>
    </div>
  );
}
