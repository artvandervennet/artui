/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Button, ButtonGroup } from '../../../components/button/react/button';

import type { ReactNode } from 'react';

const noop = (): void => {};
const TRASH = <svg />;
const HEART = <svg />;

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

      {/* toggle buttons: controlled, uncontrolled, uncontrolled that reports */}
      <Button pressed onPressedChange={noop}>
        Like
      </Button>
      <Button defaultPressed={false}>Like</Button>
      <Button onPressedChange={noop}>Like</Button>
      <Button aria-label="Like" icon={HEART} defaultPressed onPressedChange={noop} />

      {/* odyfeed's like: two icons, a count, saving, every string */}
      <Button
        aria-label="Vind ik leuk"
        icon={HEART}
        pressedIcon={HEART}
        pressed={false}
        onPressedChange={noop}
        count={12}
        countLabel="likes"
        pending
        rollbackMessage="Niet bewaard"
      />

      {/* a toggle button that is disabled but focusable */}
      <Button pressed={false} onPressedChange={noop} disabled focusableWhenDisabled aria-describedby="why" onClick={noop}>
        Like
      </Button>

      <ButtonGroup type="single" aria-label="Text alignment" value="left" onValueChange={noop}>
        <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
        <ButtonGroup.Item value="right" aria-label="Right" icon={HEART} />
      </ButtonGroup>
      <ButtonGroup type="single" aria-labelledby="align-label" defaultValue={null}>
        <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
      </ButtonGroup>
      <ButtonGroup type="multiple" aria-label="Style" value={['bold']} onValueChange={noop}>
        <ButtonGroup.Item value="bold" count={3} pending>
          Bold
        </ButtonGroup.Item>
      </ButtonGroup>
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

      {/* @ts-expect-error the layer owns aria-pressed: pass pressed and onPressedChange */}
      <Button aria-pressed="false">Bold</Button>

      {/* @ts-expect-error the element owns aria-busy */}
      <Button aria-busy="true">Save</Button>

      {/* @ts-expect-error the role is button */}
      <Button role="link">Save</Button>

      {/* @ts-expect-error only button, submit and reset are types */}
      <Button type="menu">Save</Button>

      {/* @ts-expect-error a controlled toggle button needs onPressedChange */}
      <Button pressed>Like</Button>

      {/* @ts-expect-error pressed and defaultPressed exclude each other */}
      <Button pressed defaultPressed onPressedChange={noop}>
        Like
      </Button>

      {/* @ts-expect-error a toggle button never submits */}
      <Button type="submit" pressed onPressedChange={noop}>
        Like
      </Button>

      {/* @ts-expect-error a count goes with a toggle button */}
      <Button count={12}>Like</Button>

      {/* @ts-expect-error countLabel goes with a toggle button */}
      <Button countLabel="likes">Like</Button>

      {/* @ts-expect-error pressedIcon goes with a toggle button */}
      <Button icon={HEART} pressedIcon={HEART}>
        Like
      </Button>

      {/* @ts-expect-error a rollback needs a toggle button */}
      <Button rollbackMessage="Not saved">Save</Button>

      {/* @ts-expect-error a toggle button keeps its state while pending; pendingLabel is for a plain button */}
      <Button pressed onPressedChange={noop} pending pendingLabel="Saving">
        Like
      </Button>

      {/* @ts-expect-error a toggle button needs a name too */}
      <Button icon={HEART} pressed onPressedChange={noop} />

      {/* @ts-expect-error a group needs a name */}
      <ButtonGroup type="single">
        <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
      </ButtonGroup>

      {/* @ts-expect-error a single group's value is one string */}
      <ButtonGroup type="single" aria-label="Text alignment" value={['left']} onValueChange={noop}>
        <ButtonGroup.Item value="left">Left</ButtonGroup.Item>
      </ButtonGroup>

      <ButtonGroup type="multiple" aria-label="Style">
        {/* @ts-expect-error an item needs a value */}
        <ButtonGroup.Item>Bold</ButtonGroup.Item>
      </ButtonGroup>

      <ButtonGroup type="multiple" aria-label="Style">
        {/* @ts-expect-error the group decides whether an item is pressed */}
        <ButtonGroup.Item value="bold" pressed>
          Bold
        </ButtonGroup.Item>
      </ButtonGroup>

      <ButtonGroup type="multiple" aria-label="Style">
        {/* @ts-expect-error an item is a toggle button, which never submits */}
        <ButtonGroup.Item value="bold" type="submit">
          Bold
        </ButtonGroup.Item>
      </ButtonGroup>
    </>
  );
}
