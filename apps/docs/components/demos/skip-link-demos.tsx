'use client';

import { SkipLink } from '@artui/registry';

export function SkipLinkUsageDemo() {
  return (
    <div className="w-full max-w-md text-sm">
      <SkipLink href="#main">Skip to main content</SkipLink>
      <header>
        <nav aria-label="Site" className="flex gap-3">
          <a href="#docs">Docs</a>
          <a href="#faq">FAQ</a>
        </nav>
      </header>
      <main id="main">
        <p>The main content starts here.</p>
      </main>
    </div>
  );
}
