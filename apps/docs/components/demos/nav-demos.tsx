'use client';

import { Nav } from '@artui/registry';
import { useState } from 'react';

// The docs page is wide, so the usage demo shows the links in a row; resize the window below
// 48rem to see them fold. The folded demo moves the fold the way a skin does: one rule that
// displays the toggle. It is a plain <style>, not a Tailwind class, because Tailwind's layered
// utilities lose to the unlayered component CSS.

const ACTION_CLASS =
  'min-h-11 whitespace-nowrap px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

const FOLD_ALWAYS = '.nav-demo-folded > nav > button[command="--toggle"] { display: inline-flex; }';

const SECTIONS = [
  { id: 'nav-demo-principles', title: 'Principles' },
  { id: 'nav-demo-pigments', title: 'Pigments' },
  { id: 'nav-demo-brushes', title: 'Brushes' },
] as const;

function SiteLinks({ onLogOut }: { onLogOut: () => void }) {
  return (
    <Nav.Links>
      <Nav.Item>
        <a href="/docs">Introduction</a>
      </Nav.Item>
      <Nav.Item>
        <a href="/docs/components/nav" aria-current="page">
          Nav
        </a>
      </Nav.Item>
      <Nav.Item>
        <a href="/docs/getting-started">Getting started</a>
      </Nav.Item>
      <Nav.Item fold>
        <button type="button" className={ACTION_CLASS} onClick={onLogOut}>
          Log out
        </button>
      </Nav.Item>
    </Nav.Links>
  );
}

export function NavUsageDemo() {
  const [status, setStatus] = useState('');

  return (
    <div className="w-full">
      <Nav
        aria-label="Demo site"
        onOpenChange={(open) => setStatus(open ? 'Menu open.' : 'Menu closed.')}
      >
        <Nav.Toggle />
        <SiteLinks onLogOut={() => setStatus('Logged out.')} />
      </Nav>
      <output className="block text-sm text-fd-muted-foreground mt-2">{status}</output>
    </div>
  );
}

export function NavFoldedDemo() {
  const [status, setStatus] = useState('');

  return (
    <div className="w-full">
      <style>{FOLD_ALWAYS}</style>
      <Nav
        aria-label="Folded demo site"
        className="nav-demo-folded"
        onOpenChange={(open) => setStatus(open ? 'Menu open.' : 'Menu closed.')}
      >
        <Nav.Toggle />
        <SiteLinks onLogOut={() => setStatus('Logged out.')} />
      </Nav>
      <output className="block text-sm text-fd-muted-foreground mt-2">{status}</output>
    </div>
  );
}

export function NavSpyDemo() {
  const [current, setCurrent] = useState('');

  return (
    <div className="w-full">
      {/* Sticks under the docs header, as a section nav does, so the current link stays in view
          while the sections scroll past. --fd-docs-row-3 is where the docs header ends. */}
      <div className="sticky top-(--fd-docs-row-3) z-10 bg-fd-card pb-2">
        <Nav
          aria-label="Demo sections"
          spy
          onCurrentChange={(link) => setCurrent(link?.textContent ?? '')}
        >
          <Nav.Links>
            {SECTIONS.map((section) => (
              <Nav.Item key={section.id}>
                <a href={`#${section.id}`}>{section.title}</a>
              </Nav.Item>
            ))}
          </Nav.Links>
        </Nav>
        <output className="block min-h-5 text-sm text-fd-muted-foreground mt-2">
          {current ? `Current section: ${current}.` : ''}
        </output>
      </div>
      {SECTIONS.map((section) => (
        <section
          key={section.id}
          id={section.id}
          tabIndex={-1}
          className="min-h-[50vh] py-4 border-t border-[var(--artui-border)] scroll-mt-[calc(var(--fd-docs-row-3)+6rem)]"
        >
          <h3 className="m-0">{section.title}</h3>
          <p className="text-sm text-fd-muted-foreground">
            Scroll the page: the link to this section becomes current as it crosses the top quarter
            of the window.
          </p>
        </section>
      ))}
    </div>
  );
}
