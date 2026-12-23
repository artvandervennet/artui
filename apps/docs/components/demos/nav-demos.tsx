'use client';

import { Nav } from '@artui/registry';

// Plain <style>, not Tailwind classes, because Tailwind's layered utilities lose to the unlayered
// component CSS.

const ACTION_CLASS =
  'min-h-11 whitespace-nowrap px-3 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)]';

const FOLD_ALWAYS = 'artui-nav > nav > button[command="--toggle"] { display: inline-flex; }';

const SPY_LAYOUT =
  'artui-nav { position: sticky; top: 0; background: var(--color-fd-card); } section { min-height: 80vh; scroll-margin-top: 4rem; }';

function SiteLinks() {
  return (
    <Nav.Links>
      <Nav.Item>
        <a href="#home" aria-current="page">
          Home
        </a>
      </Nav.Item>
      <Nav.Item>
        <a href="#work">Work</a>
      </Nav.Item>
      <Nav.Item>
        <a href="#about">About</a>
      </Nav.Item>
      <Nav.Item fold>
        <button type="button" className={ACTION_CLASS}>
          Log out
        </button>
      </Nav.Item>
    </Nav.Links>
  );
}

export function NavUsageDemo() {
  return (
    <div className="w-full">
      <Nav aria-label="Main">
        <Nav.Toggle />
        <SiteLinks />
      </Nav>
    </div>
  );
}

export function NavFoldedDemo() {
  return (
    <div className="w-full">
      <style>{FOLD_ALWAYS}</style>
      <Nav aria-label="Main">
        <Nav.Toggle />
        <SiteLinks />
      </Nav>
    </div>
  );
}

export function NavSpyDemo() {
  return (
    // A frame of a fixed height that scrolls inside (data-preview-height), so the sections
    // scroll past the nav as a page does.
    <div className="w-full" data-preview-height="420">
      <style>{SPY_LAYOUT}</style>
      <Nav aria-label="On this page" spy>
        <Nav.Links>
          <Nav.Item>
            <a href="#principles">Principles</a>
          </Nav.Item>
          <Nav.Item>
            <a href="#pigments">Pigments</a>
          </Nav.Item>
          <Nav.Item>
            <a href="#brushes">Brushes</a>
          </Nav.Item>
        </Nav.Links>
      </Nav>
      <section id="principles">
        <h2>Principles</h2>
      </section>
      <section id="pigments">
        <h2>Pigments</h2>
      </section>
      <section id="brushes">
        <h2>Brushes</h2>
      </section>
    </div>
  );
}
