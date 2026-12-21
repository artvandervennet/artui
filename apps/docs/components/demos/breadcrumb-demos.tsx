'use client';

import { Breadcrumb } from '@artui/registry';
import type { CSSProperties } from 'react';

// The docs page is wide, so the collapsed demo applies the narrow-screen rules at every width, the
// way a skin moves the breakpoint. It is a plain <style>, not a Tailwind class, because Tailwind's
// layered utilities lose to the unlayered component CSS.
const COLLAPSE_ALWAYS = `
.breadcrumb-demo-collapsed > nav > ol > li:not(:nth-last-child(2)) { display: none; }
.breadcrumb-demo-collapsed > nav > ol > li:nth-last-child(2)::before { content: var(--artui-breadcrumb-back) / ""; }
`;

function Items() {
  return (
    <>
      <Breadcrumb.Item href="/">Home</Breadcrumb.Item>
      <Breadcrumb.Item href="/docs">Docs</Breadcrumb.Item>
      <Breadcrumb.Item href="/docs/components/breadcrumb" current>
        Breadcrumb
      </Breadcrumb.Item>
    </>
  );
}

export function BreadcrumbUsageDemo() {
  return (
    <Breadcrumb aria-label="Demo breadcrumb">
      <Items />
    </Breadcrumb>
  );
}

export function BreadcrumbCollapsedDemo() {
  return (
    <>
      <style>{COLLAPSE_ALWAYS}</style>
      <Breadcrumb
        aria-label="Collapsed demo breadcrumb"
        collapse
        className="breadcrumb-demo-collapsed"
      >
        <Items />
      </Breadcrumb>
    </>
  );
}

export function BreadcrumbSeparatorDemo() {
  return (
    <div style={{ '--artui-breadcrumb-separator': '"›"' } as CSSProperties}>
      <Breadcrumb aria-label="Chevron demo breadcrumb">
        <Items />
      </Breadcrumb>
    </div>
  );
}
