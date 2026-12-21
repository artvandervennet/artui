/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import type { ReactNode } from "react";

import { Popover, PopoverTrigger } from "../../../components/popover/react/popover";

export function ValidUses(): ReactNode {
  return (
    <>
      {/* Plain content: no role, no name */}
      <Popover id="delivery">Delivered on Tuesday.</Popover>

      {/* A named group */}
      <Popover id="amount" role="group" aria-label="Amount">
        <button type="button">More</button>
      </Popover>

      {/* A dialog named by another element, with its own close label */}
      <Popover id="note" role="dialog" aria-labelledby="note-title" closeLabel="Sluiten" placement="top-end" offset={8}>
        <h2 id="note-title">Note</h2>
      </Popover>

      <PopoverTrigger controls="delivery">Delivery</PopoverTrigger>
      <PopoverTrigger controls="delivery" aria-label="Delivery" />
      <PopoverTrigger controls="delivery" aria-labelledby="delivery-label" className="link" />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error a group needs a name */}
      <Popover id="amount" role="group">
        <button type="button">More</button>
      </Popover>

      {/* @ts-expect-error a dialog needs a name */}
      <Popover id="note" role="dialog">
        <input aria-label="Note" />
      </Popover>

      {/* @ts-expect-error aria-label and aria-labelledby together: mutually exclusive */}
      <Popover id="note" role="dialog" aria-label="Note" aria-labelledby="note-title">
        <input aria-label="Note" />
      </Popover>

      {/* @ts-expect-error a plain panel has no role, so it takes no name */}
      <Popover id="delivery" aria-label="Delivery">Delivered on Tuesday.</Popover>

      {/* @ts-expect-error a menu is DropdownMenu's job */}
      <Popover id="actions" role="menu" aria-label="Actions">Rename</Popover>

      {/* @ts-expect-error only a dialog has a close button to label */}
      <Popover id="amount" role="group" aria-label="Amount" closeLabel="Close">More</Popover>

      {/* @ts-expect-error not a placement */}
      <Popover id="delivery" placement="below">Delivered on Tuesday.</Popover>

      {/* @ts-expect-error a trigger needs a name */}
      <PopoverTrigger controls="delivery" />

      {/* @ts-expect-error controls is required */}
      <PopoverTrigger>Delivery</PopoverTrigger>
    </>
  );
}
