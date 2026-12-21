/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Button } from '../../../components/button/react/button';

import type { ReactNode } from 'react';

const noop = (): void => {};
const TRASH = <svg />;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* text, text with an icon, aria-label with an icon, aria-labelledby with an icon */}
      <Button>Save</Button>
      <Button icon={TRASH}>Delete</Button>
      <Button aria-label="Delete" icon={TRASH} />
      <Button aria-labelledby="delete-label" icon={TRASH} />

      {/* the three types */}
      <Button type="submit">Save</Button>
      <Button type="reset">Clear</Button>

      {/* pending with a translated message, disabled, disabled but focusable */}
      <Button pending pendingLabel="Bezig met bewaren">
        Bewaar
      </Button>
      <Button disabled>Save</Button>
      <Button disabled focusableWhenDisabled aria-describedby="why">
        Save
      </Button>

      {/* button attributes and a ref */}
      <Button ref={createRef<HTMLButtonElement>()} className="primary" name="intent" value="save" onClick={noop}>
        Save
      </Button>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a button needs a name: text, aria-label or aria-labelledby */}
      <Button />

      {/* @ts-expect-error an icon button needs aria-label or aria-labelledby */}
      <Button icon={TRASH} />

      {/* @ts-expect-error aria-label replaces the text: one or the other */}
      <Button aria-label="Save the list">Save</Button>

      {/* @ts-expect-error aria-label and aria-labelledby together */}
      <Button aria-label="Delete" aria-labelledby="delete-label" icon={TRASH} />

      {/* @ts-expect-error an aria-label button needs an icon to show */}
      <Button aria-label="Delete" />

      {/* @ts-expect-error an empty name says nothing */}
      <Button aria-label="" icon={TRASH} />

      {/* @ts-expect-error "icon" is a placeholder, not a name */}
      <Button aria-label="icon" icon={TRASH} />

      {/* @ts-expect-error "Button" says nothing about what it does */}
      <Button aria-label="Button" icon={TRASH} />

      {/* JSX text is typed string, so <Button>Click here</Button> is left to the element's check. */}
      {/* @ts-expect-error "click here" says nothing, in any case */}
      <Button aria-label="click here" icon={TRASH} />

      <Button>
        {/* @ts-expect-error the text is the name, so it is a string */}
        <span>Save</span>
      </Button>

      {/* @ts-expect-error pending sets aria-disabled; focusableWhenDisabled does too */}
      <Button aria-disabled="true">Save</Button>

      {/* @ts-expect-error a toggle button is <Toggle> */}
      <Button aria-pressed="false">Bold</Button>

      {/* @ts-expect-error the role is button */}
      <Button role="link">Save</Button>

      {/* @ts-expect-error only button, submit and reset are types */}
      <Button type="menu">Save</Button>
    </>
  );
}
