/* eslint-disable react/no-children-prop -- `children=""` is the only form TypeScript reads as a literal */
/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile (because @ts-expect-error
 * without an error is itself an error).
 */

import type { ReactNode } from 'react';

import { Tree } from '../../../components/tree/react/tree';

const items = <Tree.Item value="readme">README.md</Tree.Item>;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* No selection: items are actions or links. */}
      <Tree aria-label="Files">
        <Tree.Item value="src" label="src" defaultExpanded>
          <Tree.Item value="index">index.ts</Tree.Item>
        </Tree.Item>
        <Tree.Item value="new" onClick={() => undefined}>
          New file
        </Tree.Item>
      </Tree>

      {/* Named by a heading. */}
      <Tree aria-labelledby="files-heading">{items}</Tree>

      {/* Single selection, uncontrolled and controlled. */}
      <Tree aria-label="Files" selectionMode="single" defaultValue="readme">
        {items}
      </Tree>
      <Tree aria-label="Files" selectionMode="single" value="readme" onValueChange={(value: string) => value}>
        {items}
      </Tree>

      {/* Multiple selection. */}
      <Tree aria-label="Files" selectionMode="multiple" defaultValue={['readme']}>
        {items}
      </Tree>
      <Tree aria-label="Files" selectionMode="multiple" value={[]} onValueChange={(value: string[]) => value}>
        {items}
      </Tree>

      {/* Expanded, controlled. */}
      <Tree aria-label="Files" expanded={['src']} onExpandedChange={(expanded: string[]) => expanded} className="files">
        {items}
      </Tree>

      {/* A navigation tree of links. */}
      <Tree aria-label="Guide">
        <Tree.Item value="start" href="/start" aria-current="page">
          Getting started
        </Tree.Item>
      </Tree>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error the tree needs a name */}
      <Tree>{items}</Tree>

      {/* @ts-expect-error the tree takes one name, not both */}
      <Tree aria-label="Files" aria-labelledby="files-heading">{items}</Tree>

      {/* @ts-expect-error a name that says nothing */}
      <Tree aria-label="">{items}</Tree>

      {/* @ts-expect-error without a selection mode there is no value */}
      <Tree aria-label="Files" defaultValue="readme">{items}</Tree>

      {/* @ts-expect-error single mode takes one value, not a list */}
      <Tree aria-label="Files" selectionMode="single" defaultValue={['readme']}>{items}</Tree>

      {/* @ts-expect-error multiple mode takes a list */}
      <Tree aria-label="Files" selectionMode="multiple" defaultValue="readme">{items}</Tree>

      {/* @ts-expect-error a controlled value needs onValueChange */}
      <Tree aria-label="Files" selectionMode="single" value="readme">{items}</Tree>

      {/* @ts-expect-error value and defaultValue together: pick one */}
      <Tree aria-label="Files" selectionMode="single" value="readme" defaultValue="readme" onValueChange={() => undefined}>{items}</Tree>

      {/* @ts-expect-error a controlled expanded needs onExpandedChange */}
      <Tree aria-label="Files" expanded={['src']}>{items}</Tree>

      {/* @ts-expect-error selectionMode is "none", "single" or "multiple" */}
      <Tree aria-label="Files" selectionMode="many">{items}</Tree>

      {/* @ts-expect-error every item needs a value */}
      <Tree.Item>README.md</Tree.Item>

      {/* @ts-expect-error every item needs text: a label or text children */}
      <Tree.Item value="a" />

      {/* @ts-expect-error a leaf named by its text needs real text */}
      <Tree.Item value="a" children="" />

      {/* @ts-expect-error without a label the children are the text, not nested items */}
      <Tree.Item value="src">
        <Tree.Item value="index">index.ts</Tree.Item>
      </Tree.Item>

      {/* @ts-expect-error a label that says nothing */}
      <Tree.Item value="a" label="icon" />
    </>
  );
}
