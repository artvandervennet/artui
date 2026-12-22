import { useState } from 'react';

import { Tree } from '@/components/ui/react/tree';

export function ProjectFiles() {
  const [expanded, setExpanded] = useState(['src']);

  return (
    <>
      <button type="button" onClick={() => setExpanded(['src', 'src/components'])}>Expand all</button>
      <Tree aria-label="Project files" expanded={expanded} onExpandedChange={setExpanded}>
        <Tree.Item value="src" label="src">
          <Tree.Item value="src/components" label="components">
            <Tree.Item value="src/components/button.tsx">button.tsx</Tree.Item>
          </Tree.Item>
        </Tree.Item>
      </Tree>
    </>
  );
}
