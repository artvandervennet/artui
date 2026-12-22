import type { ReactNode } from 'react';

import { OpenInStackblitzButton } from '@/components/docs/open-in-stackblitz-button';
import { PreviewIframe } from '@/components/preview/preview-iframe';

/**
 * A usage example: the live component on top, in its own frame, and its code underneath. The
 * demo must do exactly what the code shows. The heading stays above, outside. `demo` is the
 * demo's export name, as in components/preview/previews.tsx.
 *
 *   ### Full options with show()
 *
 *   <Example title="Full options with show()" demo="ToastFullOptionsDemo">
 *
 *   ```ts
 *   toast.show({ … });
 *   ```
 *
 *   </Example>
 */
export function Example({
  title,
  demo,
  children,
}: {
  title: string;
  demo: string;
  children: ReactNode;
}) {
  return (
    <figure
      aria-label={`${title}: live example and code`}
      className="example not-prose my-5 rounded-xl border border-fd-border"
    >
      <div className="demo-stage overflow-hidden rounded-t-xl bg-fd-card">
        <PreviewIframe name={demo} title={`${title}: live example`} />
      </div>
      <div className="example-code border-t border-fd-border">{children}</div>
      <OpenInStackblitzButton title={title} demo={demo} />
    </figure>
  );
}
