import type { ReactNode } from 'react';

/**
 * A usage example: the live component on top, in the playground's preview stage, and its code
 * underneath. The demo must do exactly what the code shows. The heading stays above, outside.
 *
 *   ### Full options with show()
 *
 *   <Example title="Full options with show()" demo={<ToastFullOptionsDemo />}>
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
  demo: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure
      aria-label={`${title}: live example and code`}
      className="example not-prose my-5 rounded-xl border border-fd-border"
    >
      {/* demo-stage: the docs site is repainted, the components are not. See global.css. */}
      <div className="demo-stage flex min-h-28 flex-wrap items-center justify-center gap-4 rounded-t-xl bg-fd-card p-6">
        {demo}
      </div>
      <div className="example-code border-t border-fd-border">{children}</div>
    </figure>
  );
}
