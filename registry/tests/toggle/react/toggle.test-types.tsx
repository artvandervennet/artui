/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Toggle, ToggleGroup, ToggleGroupItem } from '../../../components/toggle/react/toggle';

import type { ReactNode } from 'react';

const noop = (): void => {};
const HEART = <svg />;

export function ValidUses(): ReactNode {
  return (
    <>
      {/* text, aria-label with an icon, aria-labelledby with an icon */}
      <Toggle>Like</Toggle>
      <Toggle aria-label="Like" icon={HEART} />
      <Toggle aria-labelledby="like-label" icon={HEART} />

      {/* controlled, uncontrolled */}
      <Toggle pressed onPressedChange={noop}>
        Like
      </Toggle>
      <Toggle defaultPressed onPressedChange={noop}>
        Like
      </Toggle>

      {/* odyfeed's like: two icons, a count, saving, every string */}
      <Toggle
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

      {/* button attributes and a ref */}
      <Toggle ref={createRef<HTMLButtonElement>()} className="action" aria-describedby="hint" aria-disabled="true" onClick={noop}>
        Like
      </Toggle>

      <ToggleGroup type="single" aria-label="Text alignment" value="left" onValueChange={noop}>
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
        <ToggleGroupItem value="right" aria-label="Right" icon={HEART} />
      </ToggleGroup>
      <ToggleGroup type="single" aria-labelledby="align-label" defaultValue={null}>
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
      </ToggleGroup>
      <ToggleGroup type="multiple" aria-label="Style" value={['bold']} onValueChange={noop}>
        <ToggleGroupItem value="bold">Bold</ToggleGroupItem>
      </ToggleGroup>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error an icon toggle needs aria-label or aria-labelledby */}
      <Toggle icon={HEART} />

      {/* @ts-expect-error aria-label replaces the text: one or the other */}
      <Toggle aria-label="Like">Liked</Toggle>

      {/* @ts-expect-error an aria-label toggle needs an icon to show */}
      <Toggle aria-label="Like" />

      {/* @ts-expect-error a controlled toggle needs onPressedChange */}
      <Toggle pressed>Like</Toggle>

      {/* @ts-expect-error pressed and defaultPressed exclude each other */}
      <Toggle pressed defaultPressed onPressedChange={noop}>
        Like
      </Toggle>

      {/* @ts-expect-error the layer owns aria-pressed */}
      <Toggle aria-pressed="true">Like</Toggle>

      {/* @ts-expect-error the layer owns the type */}
      <Toggle type="submit">Like</Toggle>

      {/* @ts-expect-error a group needs a name */}
      <ToggleGroup type="single">
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
      </ToggleGroup>

      {/* @ts-expect-error a single group's value is one string */}
      <ToggleGroup type="single" aria-label="Text alignment" value={['left']} onValueChange={noop}>
        <ToggleGroupItem value="left">Left</ToggleGroupItem>
      </ToggleGroup>

      <ToggleGroup type="multiple" aria-label="Style">
        {/* @ts-expect-error an item needs a value */}
        <ToggleGroupItem>Bold</ToggleGroupItem>
      </ToggleGroup>

      <ToggleGroup type="multiple" aria-label="Style">
        {/* @ts-expect-error the group decides whether an item is pressed */}
        <ToggleGroupItem value="bold" pressed>
          Bold
        </ToggleGroupItem>
      </ToggleGroup>
    </>
  );
}
