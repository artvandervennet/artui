'use client';

import type { Separator } from 'fumadocs-core/page-tree';

// The page tree has one kind of separator. These names, from
// content/docs/components/meta.json, are groups inside "Components" and are
// drawn one step quieter than a section title.
const COMPONENT_GROUPS = new Set([
  'Forms',
  'Actions',
  'Overlays',
  'Navigation',
  'Content',
  'Status',
  'Utilities',
]);

/** A sidebar heading: a section title, or a group of components inside one. */
export function SidebarSeparator({ item }: { item: Separator }) {
  const level =
    typeof item.name === 'string' && COMPONENT_GROUPS.has(item.name) ? 'group' : 'section';
  return (
    <p className="sidebar-heading" data-level={level}>
      {item.name}
    </p>
  );
}
