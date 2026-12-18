'use client';

import { Select } from '@artui/registry';
import { useSyncExternalStore } from 'react';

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
 * The site-wide framework menu, in the docs top bar: artui's own Select, restyled through its
 * tokens (see app/global.css).
 */
export function FrameworkSelect() {
  const framework = useSyncExternalStore(subscribeToFramework, getFramework, getServerFramework);

  return (
    <span className="framework-select">
      <Select
        aria-label="Framework"
        value={framework}
        onValueChange={(value) => {
          if (isFramework(value)) setFramework(value);
        }}
      >
        {FRAMEWORKS.map((option) => (
          <Select.Option key={option} value={option}>
            {FRAMEWORK_LABELS[option]}
          </Select.Option>
        ))}
      </Select>
    </span>
  );
}
