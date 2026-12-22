'use client';

import { Dialog, DialogTrigger } from '@artui/registry';
import { useRef, useState } from 'react';

// Each demo adds the DialogTrigger that the example's code leaves out, and a dialog id unique on
// the page. The handlers the code only names (handleDelete, handleDiscard) close the dialog.

const TRIGGER_CLASS =
  'min-h-11 px-4 rounded-md border-0 bg-fd-primary text-fd-primary-foreground font-medium text-sm cursor-pointer hover:opacity-90 transition-opacity';
const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

export function DialogUsageDemo() {
  const [open, setOpen] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  function handleDelete() {
    setIsDeleted(true);
    setOpen(false);
  }

  return (
    <>
      <DialogTrigger
        className={TRIGGER_CLASS}
        controls="confirm-delete"
        open={open}
        onClick={() => {
          setIsDeleted(false);
          setOpen(true);
        }}
      >
        Delete item
      </DialogTrigger>
      <Dialog
        id="confirm-delete"
        open={open}
        onClose={() => setOpen(false)}
        title="Confirm deletion"
      >
        <p>This action cannot be undone.</p>
        <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="button" className={BUTTON_CLASS} onClick={handleDelete}>
          Delete
        </button>
      </Dialog>
      <output className="text-sm text-fd-muted-foreground">
        {isDeleted ? 'Item deleted.' : ''}
      </output>
    </>
  );
}

export function DialogDescriptionDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <DialogTrigger
        className={TRIGGER_CLASS}
        controls="delete-account"
        open={open}
        onClick={() => setOpen(true)}
      >
        Delete account
      </DialogTrigger>
      <Dialog
        id="delete-account"
        open={open}
        onClose={() => setOpen(false)}
        title="Delete account"
        description="Your data will be permanently removed after 30 days."
      >
        <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
          Cancel
        </button>
        <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
          Delete account
        </button>
      </Dialog>
    </>
  );
}

export function DialogInitialFocusDemo() {
  const [open, setOpen] = useState(false);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  return (
    <>
      <DialogTrigger
        className={TRIGGER_CLASS}
        controls="unsaved-changes"
        open={open}
        onClick={() => setOpen(true)}
      >
        Close editor
      </DialogTrigger>
      <Dialog
        id="unsaved-changes"
        open={open}
        onClose={() => setOpen(false)}
        title="Unsaved changes"
        initialFocusRef={keepEditingRef}
      >
        <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
          Discard changes
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          ref={keepEditingRef}
          onClick={() => setOpen(false)}
        >
          Keep editing
        </button>
      </Dialog>
    </>
  );
}

export function DialogExternalLabelDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2 id="dialog-heading" className="m-0 text-base font-semibold">
        Account settings
      </h2>
      <DialogTrigger
        className={TRIGGER_CLASS}
        controls="account-settings"
        open={open}
        onClick={() => setOpen(true)}
      >
        Edit settings
      </DialogTrigger>
      <Dialog
        id="account-settings"
        open={open}
        onClose={() => setOpen(false)}
        aria-labelledby="dialog-heading"
      >
        <p>Manage your account details.</p>
        {/* The code links to /account, which the docs site does not have. */}
        <a href="#external-label" className="underline">
          Open account page
        </a>
      </Dialog>
    </>
  );
}

export function DialogAlertDemo() {
  const [open, setOpen] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  function handleDelete() {
    setIsDeleted(true);
    setOpen(false);
  }

  return (
    <>
      <DialogTrigger
        className={TRIGGER_CLASS}
        controls="delete-project"
        open={open}
        onClick={() => {
          setIsDeleted(false);
          setOpen(true);
        }}
      >
        Delete project
      </DialogTrigger>
      <Dialog
        alert
        id="delete-project"
        open={open}
        onClose={() => setOpen(false)}
        title="Delete project?"
        description="The project and its 24 files are deleted for good."
        cancelLabel="Keep project"
      >
        <button type="button" className={BUTTON_CLASS} onClick={handleDelete}>
          Delete project
        </button>
      </Dialog>
      <output className="text-sm text-fd-muted-foreground">
        {isDeleted ? 'Project deleted.' : ''}
      </output>
    </>
  );
}

export function DialogNoBackdropDismissDemo() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <DialogTrigger
        className={TRIGGER_CLASS}
        controls="required-confirmation"
        open={open}
        onClick={() => setOpen(true)}
      >
        Continue
      </DialogTrigger>
      <Dialog
        id="required-confirmation"
        open={open}
        onClose={() => setOpen(false)}
        title="Required confirmation"
        closeOnBackdropClick={false}
      >
        <p>Please confirm before continuing.</p>
        <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
          OK
        </button>
      </Dialog>
    </>
  );
}
