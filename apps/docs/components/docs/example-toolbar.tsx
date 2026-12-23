'use client';

import { RotateCcw } from 'lucide-react';
import { useRef, useSyncExternalStore } from 'react';

import { OpenInStackblitzButton } from '@/components/docs/open-in-stackblitz-button';
import type { Framework } from '@/lib/framework';
import {
  FRAMEWORK_LABELS,
  FRAMEWORKS,
  getFramework,
  getServerFramework,
  setFramework,
  subscribeToFramework,
} from '@/lib/framework';

/**
 * The bar on top of an example or a playground: the framework its code is shown in, and what a
 * reader can do with it. The framework is the site-wide one, so every example follows. `code`
 * is a playground's current code per framework; without it the page has no StackBlitz button
 * for it. A playground has no reset: its controls hold its state.
 */
export function ExampleToolbar({
  title,
  code,
  hasStackblitz = true,
}: {
  title: string;
  code?: Partial<Record<Framework, string>>;
  hasStackblitz?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const framework = useSyncExternalStore(subscribeToFramework, getFramework, getServerFramework);

  function handleReset() {
    ref.current?.closest('figure')?.querySelector('iframe')?.contentWindow?.location.reload();
  }

  return (
    <div ref={ref} className="example-toolbar">
      {/* biome-ignore lint/a11y/useSemanticElements: a fieldset would need a visible legend */}
      <div
        role="group"
        aria-label={`Framework of the code: ${title}`}
        className="example-frameworks"
      >
        {FRAMEWORKS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={option === framework}
            onClick={() => setFramework(option)}
          >
            {FRAMEWORK_LABELS[option]}
          </button>
        ))}
      </div>
      <div className="example-actions">
        {hasStackblitz ? <OpenInStackblitzButton title={title} code={code} iconOnly /> : null}
        {code ? null : (
          <button type="button" className="example-icon-button" onClick={handleReset}>
            <RotateCcw aria-hidden="true" />
            <span className="sr-only">Reset demo: {title}</span>
          </button>
        )}
      </div>
    </div>
  );
}
