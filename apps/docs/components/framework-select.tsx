'use client';

import { useId, useSyncExternalStore } from 'react';

import {
  FRAMEWORK_LABELS,
  FRAMEWORKS,
  getFramework,
  getServerFramework,
  isFramework,
  setFramework,
  subscribeToFramework,
} from '@/lib/framework';

/**
 * The site-wide framework menu, in the docs top bar and the landing header.
 * Its label says "Framework" where the bar has room for the word; elsewhere it
 * is visually hidden but still names the menu (see app/global.css).
 */
export function FrameworkSelect() {
  const id = useId();
  const framework = useSyncExternalStore(subscribeToFramework, getFramework, getServerFramework);

  return (
    <span className="framework-select">
      <label htmlFor={id}>Framework</label>
      <select
        id={id}
        data-framework-select=""
        value={framework}
        onChange={(event) => {
          if (isFramework(event.target.value)) setFramework(event.target.value);
        }}
      >
        {FRAMEWORKS.map((option) => (
          <option key={option} value={option}>
            {FRAMEWORK_LABELS[option]}
          </option>
        ))}
      </select>
    </span>
  );
}
