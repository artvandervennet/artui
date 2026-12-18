/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from 'react';

import { Nav } from '../../../components/nav/react/nav';

const links = (
  <Nav.Links>
    <Nav.Item>
      <a href="/">Home</a>
    </Nav.Item>
  </Nav.Links>
);

export function ValidUses(): ReactNode {
  return (
    <>
      <Nav aria-label="Main">{links}</Nav>
      <Nav aria-labelledby="nav-title">{links}</Nav>
      <Nav aria-label="On this page" spy onOpenChange={() => {}} onCurrentChange={() => {}}>
        <Nav.Toggle />
        {links}
      </Nav>
      <Nav aria-label="Main">
        <Nav.Toggle>Menü</Nav.Toggle>
        {links}
      </Nav>
      <Nav aria-label="Main">
        <Nav.Toggle aria-label="Open the menu" />
        {links}
      </Nav>
      <Nav aria-label="Main">
        <Nav.Links>
          <Nav.Item fold>
            <button type="button">Log out</button>
          </Nav.Item>
        </Nav.Links>
      </Nav>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a nav needs a name: aria-label or aria-labelledby */}
      <Nav>{links}</Nav>

      {/* @ts-expect-error aria-label and aria-labelledby together: keep one */}
      <Nav aria-label="Main" aria-labelledby="nav-title">
        {links}
      </Nav>

      {/* @ts-expect-error an empty name says nothing */}
      <Nav aria-label="">{links}</Nav>

      {/* @ts-expect-error "Navigation" repeats the role screen readers already announce */}
      <Nav aria-label="Navigation">{links}</Nav>

      <Nav aria-label="Main">
        {/* @ts-expect-error the toggle takes text or aria-label, not both */}
        <Nav.Toggle aria-label="Open the menu">Menu</Nav.Toggle>
        {links}
      </Nav>

      <Nav aria-label="Main">
        {/* @ts-expect-error the toggle owns its command */}
        <Nav.Toggle command="show-modal" />
        {links}
      </Nav>
    </>
  );
}
