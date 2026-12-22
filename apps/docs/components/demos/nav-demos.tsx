'use client';

import { Nav } from '@artui/registry';
import { useState } from 'react';

// The demos move the fold the way a skin does: one rule that shows or hides the toggle. The
// usage demo's frame is narrower than 48rem, so it folds below 30rem instead, to show the links
// in a row next to the folded demo. Plain <style>, not Tailwind classes, because Tailwind's
// layered utilities lose to the unlayered component CSS.

const ACTION_CLASS =
  'min-h-11 whitespace-nowrap px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

const FOLD_NARROW =
  '@media (width >= 30rem) { .nav-demo-usage > nav > button[command="--toggle"] { display: none; } }';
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
        <a href="#nav-demo-home" aria-current="page">
          Home
        </a>
      </Nav.Item>
      <Nav.Item>
        <a href="#nav-demo-work">Work</a>
      </Nav.Item>
      <Nav.Item>
        <a href="#nav-demo-about">About</a>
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
      <style>{FOLD_NARROW}</style>
      <Nav
        aria-label="Demo site"
        className="nav-demo-usage"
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
    // A frame of a fixed height that scrolls inside (data-preview-height), so the sections
    // scroll past the nav as a page does.
    <div className="w-full" data-preview-height="420">
      <div className="sticky top-0 z-10 bg-fd-card pb-2">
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
          className="min-h-[20rem] py-4 border-t border-[var(--artui-border)] scroll-mt-24"
        >
          <h3 className="m-0">{section.title}</h3>
          <p className="text-sm text-fd-muted-foreground">
            Scroll this box: the link to this section becomes current as it crosses the top quarter
            of the window.
          </p>
        </section>
      ))}
    </div>
  );
}
