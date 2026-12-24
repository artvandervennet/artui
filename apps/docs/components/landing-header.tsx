'use client';

import { paintHeader } from '@vandervennet/gesso/components/header.js';
import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Nav } from '../../../registry/components/nav/react/nav';

export type LandingHeaderProps = {
  /** What stands at the end of the bar, on a small screen too. */
  actions: ReactNode;
};

/**
 * The landing page's sticky header: Gesso's `.header` around artui's nav. Gesso's paintHeader
 * needs the DOM (it measures the bands the page scrolls through), so it starts after mount.
 */
export function LandingHeader({ actions }: LandingHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (!headerRef.current) return;
    return paintHeader(headerRef.current);
  }, []);

  return (
    <header ref={headerRef} className="header" data-paint="deep">
      <a className="wordmark" href="#top">
        Artui
      </a>
      <Nav spy aria-label="On this page">
        <Nav.Toggle>Menu</Nav.Toggle>
        <Nav.Links>
          <Nav.Item>
            <a href="#contract">The contract</a>
          </Nav.Item>
          <Nav.Item>
            <a href="#distribution">Your code</a>
          </Nav.Item>
          <Nav.Item>
            <a href="#limits">What it is not</a>
          </Nav.Item>
        </Nav.Links>
      </Nav>
      <div className="actions">{actions}</div>
    </header>
  );
}
