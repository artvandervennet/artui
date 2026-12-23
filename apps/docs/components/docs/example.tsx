import type { ReactNode } from 'react';

import { ExampleToolbar } from '@/components/docs/example-toolbar';
import { PreviewIframe } from '@/components/preview/preview-iframe';

/**
 * A usage example: a card with a toolbar and the live component, in its own frame, and its code
 * in a panel underneath. The demo must do exactly what the code shows. The heading stays above, outside. `demo` is the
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
    <figure aria-label={`${title}: live example and code`} className="example not-prose my-6">
      <div className="example-card">
        <ExampleToolbar title={title} />
        <div className="demo-stage bg-fd-card">
          <PreviewIframe name={demo} title={`${title}: live example`} minHeight={144} />
        </div>
      </div>
      <div className="example-code">{children}</div>
    </figure>
  );
}
