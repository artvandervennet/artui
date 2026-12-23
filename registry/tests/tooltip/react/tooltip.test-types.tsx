/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { Tooltip } from '../../../components/tooltip/react/tooltip';

import type { ReactNode } from 'react';

export function ValidUses(): ReactNode {
  return (
    <>
      {/* names an icon button, describes a named one */}
      <Tooltip kind="label" text="Bold">
        <button type="button">
          <svg aria-hidden="true" />
        </button>
      </Tooltip>
      <Tooltip kind="description" text="Saves a draft" id="save-tip" className="tip">
        <button type="button">Save</button>
      </Tooltip>

      {/* a link */}
      <Tooltip kind="label" text="Source code">
        <a href="https://example.com/code">
          <svg aria-hidden="true" />
        </a>
      </Tooltip>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error the kind is a required choice */}
      <Tooltip text="Bold">
        <button type="button" />
      </Tooltip>

      {/* @ts-expect-error "name" is not a kind */}
      <Tooltip kind="name" text="Bold">
        <button type="button" />
      </Tooltip>

      {/* @ts-expect-error the text is required */}
      <Tooltip kind="label">
        <button type="button" />
      </Tooltip>

      {/* @ts-expect-error an empty text says nothing */}
      <Tooltip kind="label" text="">
        <button type="button" />
      </Tooltip>

      {/* @ts-expect-error a placeholder text says nothing */}
      <Tooltip kind="label" text="icon">
        <button type="button" />
      </Tooltip>

      {/* @ts-expect-error the text is a string: no links or buttons in a tooltip */}
      <Tooltip kind="description" text={<a href="/help">Help</a>}>
        <button type="button">Save</button>
      </Tooltip>

      {/* @ts-expect-error one control, not text */}
      <Tooltip kind="description" text="Saves a draft">
        Save
      </Tooltip>

      {/* @ts-expect-error one control, not two */}
      <Tooltip kind="description" text="Saves a draft">
        <button type="button">Save</button>
        <button type="button">Cancel</button>
      </Tooltip>
    </>
  );
}
