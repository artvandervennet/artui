import { useState } from 'react';

import { Tree } from '@/components/ui/react/tree';

export function FilesToShare() {
  const [files, setFiles] = useState<string[]>([]);

  return (
    <>
      <Tree aria-label="Files to share" selectionMode="multiple" value={files} onValueChange={setFiles}>
        <Tree.Item value="src" label="src" defaultExpanded>
          <Tree.Item value="src/index.ts">index.ts</Tree.Item>
        </Tree.Item>
        <Tree.Item value="README.md">README.md</Tree.Item>
      </Tree>
      <p>{files.length === 0 ? 'No files selected.' : `${files.length} selected: ${files.join(', ')}`}</p>
    </>
  );
}
