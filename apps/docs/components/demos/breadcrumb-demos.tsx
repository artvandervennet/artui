'use client';

import { Breadcrumb } from '@artui/registry';

// The docs page is wide, so the collapsed demo applies the narrow-screen rules at every width, the
// way a skin moves the breakpoint. It is a plain <style>, not a Tailwind class, because Tailwind's
// layered utilities lose to the unlayered component CSS.
const COLLAPSE_ALWAYS = `
.breadcrumb-demo-collapsed > nav > ol > li:not(:nth-last-child(2)) { display: none; }
.breadcrumb-demo-collapsed > nav > ol > li:nth-last-child(2)::before { content: var(--artui-breadcrumb-back) / ""; }
`;

// Hash links, as in the playground: a real address would load that page inside the frame.
function Items() {
  return (
    <>
      <Breadcrumb.Item href="#demo/">Home</Breadcrumb.Item>
      <Breadcrumb.Item href="#demo/docs">Docs</Breadcrumb.Item>
      <Breadcrumb.Item href="#demo/docs/components/breadcrumb" current>
        Breadcrumb
      </Breadcrumb.Item>
    </>
  );
}

export function BreadcrumbUsageDemo() {
  return (
    <Breadcrumb aria-label="Breadcrumb">
      <Items />
    </Breadcrumb>
  );
}

export function BreadcrumbCollapsedDemo() {
  return (
    <>
      <style>{COLLAPSE_ALWAYS}</style>
      <Breadcrumb aria-label="Breadcrumb" collapse className="breadcrumb-demo-collapsed">
        <Items />
      </Breadcrumb>
    </>
  );
}

export function BreadcrumbSeparatorDemo() {
  return (
    <>
      <style>{'artui-breadcrumb { --artui-breadcrumb-separator: "›"; }'}</style>
      <Breadcrumb aria-label="Breadcrumb">
        <Items />
      </Breadcrumb>
    </>
  );
}
