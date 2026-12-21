/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { Toolbar } from '../../../components/toolbar/react/toolbar';

import type { ReactNode } from 'react';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* aria-label, aria-labelledby */}
      <Toolbar aria-label="Text formatting">
        <button type="button">Bold</button>
      </Toolbar>
      <Toolbar aria-labelledby="tools-heading">
        <button type="button">Bold</button>
      </Toolbar>

      {/* orientation, the element it acts on, a class, groups and separators */}
      <Toolbar aria-label="Drawing tools" orientation="vertical" aria-controls="canvas" className="tools">
        <Toolbar.Group aria-label="Shapes">
          <button type="button">Circle</button>
        </Toolbar.Group>
        <Toolbar.Separator />
        <Toolbar.Group aria-labelledby="colours-heading" className="colours">
          <button type="button">Red</button>
        </Toolbar.Group>
        <Toolbar.Separator className="rule" />
      </Toolbar>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no name: needs aria-label or aria-labelledby */}
      <Toolbar>
        <button type="button">Bold</button>
      </Toolbar>

      {/* @ts-expect-error aria-label and aria-labelledby are mutually exclusive */}
      <Toolbar aria-label="Text formatting" aria-labelledby="tools-heading">
        <button type="button">Bold</button>
      </Toolbar>

      {/* @ts-expect-error an empty name says nothing */}
      <Toolbar aria-label="">
        <button type="button">Bold</button>
      </Toolbar>

      {/* @ts-expect-error the orientation is horizontal or vertical */}
      <Toolbar aria-label="Text formatting" orientation="diagonal">
        <button type="button">Bold</button>
      </Toolbar>

      {/* @ts-expect-error the role belongs to the component */}
      <Toolbar aria-label="Text formatting" role="menubar">
        <button type="button">Bold</button>
      </Toolbar>

      {/* @ts-expect-error aria-orientation follows orientation */}
      <Toolbar aria-label="Text formatting" aria-orientation="vertical">
        <button type="button">Bold</button>
      </Toolbar>

      {/* @ts-expect-error a group needs a name */}
      <Toolbar.Group>
        <button type="button">Bold</button>
      </Toolbar.Group>

      {/* @ts-expect-error a group takes one name, not two */}
      <Toolbar.Group aria-label="Style" aria-labelledby="style-heading">
        <button type="button">Bold</button>
      </Toolbar.Group>

      {/* @ts-expect-error a separator holds nothing */}
      <Toolbar.Separator>|</Toolbar.Separator>
    </>
  );
}
