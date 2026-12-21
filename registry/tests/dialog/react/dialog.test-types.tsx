/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from "react";

import { Dialog } from "../../../components/dialog/react/dialog";

import type { ReactNode } from "react";

const noop = () => {};
const cancelRef = createRef<HTMLButtonElement>();

export function ValidUses(): ReactNode {
  return (
    <>
      {/* title prop: visible h2 heading */}
      <Dialog open onClose={noop} title="Confirm deletion">
        <p>Are you sure?</p>
      </Dialog>

      {/* aria-labelledby referencing an external element */}
      <Dialog open onClose={noop} aria-labelledby="external-heading">
        <p>Content</p>
      </Dialog>

      {/* With optional description */}
      <Dialog
        open
        onClose={noop}
        title="Settings"
        description="Adjust your preferences."
      >
        <p>Content</p>
      </Dialog>

      {/* Without alert, nothing changes: no description or cancelLabel needed */}
      <Dialog open onClose={noop} title="Settings" alert={false} closeOnBackdropClick={false} initialFocusRef={cancelRef}>
        <p>Content</p>
      </Dialog>

      {/* alert: description and cancelLabel are required */}
      <Dialog
        alert
        open
        onClose={noop}
        title="Delete project?"
        description="Its files are removed for good."
        cancelLabel="Keep project"
      >
        <button type="button">Delete</button>
      </Dialog>

      {/* alert with aria-labelledby */}
      <Dialog
        alert
        open
        onClose={noop}
        aria-labelledby="external-heading"
        description="Its files are removed for good."
        cancelLabel="Keep project"
      >
        <button type="button">Delete</button>
      </Dialog>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no label source: must provide title or aria-labelledby */}
      <Dialog open onClose={noop}>
        <p>Content</p>
      </Dialog>

      {/* @ts-expect-error title and aria-labelledby together: mutually exclusive */}
      <Dialog open onClose={noop} title="Heading" aria-labelledby="external">
        <p>Content</p>
      </Dialog>

      {/* @ts-expect-error alert without description: the alert must say what will happen */}
      <Dialog alert open onClose={noop} title="Delete project?" cancelLabel="Keep project">
        <button type="button">Delete</button>
      </Dialog>

      {/* @ts-expect-error alert without cancelLabel: focus needs a safe button to start on */}
      <Dialog alert open onClose={noop} title="Delete project?" description="Its files are removed for good.">
        <button type="button">Delete</button>
      </Dialog>

      {/* @ts-expect-error an alert dialog never closes on a backdrop click */}
      <Dialog alert open onClose={noop} title="Delete project?" description="Its files are removed for good." cancelLabel="Keep project" closeOnBackdropClick>
        <button type="button">Delete</button>
      </Dialog>

      {/* @ts-expect-error an alert dialog focuses its cancel button, not initialFocusRef */}
      <Dialog alert open onClose={noop} title="Delete project?" description="Its files are removed for good." cancelLabel="Keep project" initialFocusRef={cancelRef}>
        <button type="button">Delete</button>
      </Dialog>

      {/* @ts-expect-error cancelLabel without alert: only an alert dialog renders a cancel button */}
      <Dialog open onClose={noop} title="Settings" cancelLabel="Keep project">
        <p>Content</p>
      </Dialog>
    </>
  );
}
