'use client';

import { SkipLink } from '@artui/registry';

// The demo is a small page of its own. contain: layout makes the box the containing block of the
// fixed skip link, so the link shows at the top of the box, not of the docs page.
export function SkipLinkUsageDemo() {
  return (
    <div className="w-full max-w-md rounded-lg border border-fd-border bg-fd-background p-3 [contain:layout]">
      <p className="m-0 min-h-11 text-sm text-fd-muted-foreground">
        Click this line, then press Tab.
      </p>
      <SkipLink href="#skip-link-demo-content">Skip to main content</SkipLink>
      <div className="flex flex-wrap gap-3 border-b border-fd-border py-3 text-sm">
        <a href="/docs">Docs</a>
        <a href="/docs/getting-started">Getting started</a>
        <a href="/docs/principles/native-elements-first">Principles</a>
        <a href="/docs/faq">FAQ</a>
      </div>
      <div id="skip-link-demo-content" className="scroll-mt-24 pt-3 text-sm">
        <p className="m-0">The main content starts here.</p>
        <a href="/docs/components/nav">Next: the nav</a>
      </div>
    </div>
  );
}
