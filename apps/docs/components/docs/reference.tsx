import type { ReactNode } from 'react';

/**
 * Reference material a reader looks up rather than reads, closed until opened: a code block
 * longer than about 20 lines, or a very long secondary table. A native <details>, so it opens
 * with the keyboard and without JavaScript. Put the section's heading above it, outside, so
 * the table of contents and anchor links keep working.
 *
 *   <Reference summary="Show the full example">
 *
 *   ```tsx
 *   …
 *   ```
 *
 *   </Reference>
 */
export function Reference({ summary, children }: { summary: string; children: ReactNode }) {
  return (
    <details className="reference">
      <summary className="not-prose">{summary}</summary>
      {children}
    </details>
  );
}
