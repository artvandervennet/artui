'use client';

import { Popover, PopoverTrigger } from '@artui/registry';
import { useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

const FIELD_CLASS =
  'min-h-11 px-3 rounded-md border border-[var(--artui-control-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)]';

export function PopoverUsageDemo() {
  return (
    <div>
      <PopoverTrigger controls="popover-demo-delivery" className={BUTTON_CLASS}>
        Delivery
      </PopoverTrigger>
      <Popover id="popover-demo-delivery">
        <p className="m-0">Delivered on Tuesday between 9 and 12.</p>
      </Popover>
    </div>
  );
}

export function PopoverDialogDemo() {
  const [open, setOpen] = useState(false);

  return (
    <div>
      <PopoverTrigger controls="gift-note" className={BUTTON_CLASS}>
        Add a gift note
      </PopoverTrigger>
      <Popover
        id="gift-note"
        role="dialog"
        aria-label="Gift note"
        open={open}
        onOpenChange={setOpen}
      >
        <div className="grid gap-2">
          <label className="grid gap-1">
            Note
            <input name="note" className={FIELD_CLASS} />
          </label>
          <button type="button" className={BUTTON_CLASS} onClick={() => setOpen(false)}>
            Save
          </button>
        </div>
      </Popover>
    </div>
  );
}

export function PopoverGroupDemo() {
  return (
    <div>
      <PopoverTrigger controls="columns" className={BUTTON_CLASS}>
        Columns
      </PopoverTrigger>
      <Popover id="columns" role="group" aria-label="Columns" placement="bottom-end">
        <div className="grid gap-2">
          <label>
            <input type="checkbox" name="column" value="email" defaultChecked /> Email
          </label>
          <label>
            <input type="checkbox" name="column" value="phone" /> Phone
          </label>
        </div>
      </Popover>
    </div>
  );
}

export function PopoverSharedDemo() {
  const [person, setPerson] = useState('Ann');

  return (
    <div className="flex gap-2">
      <PopoverTrigger controls="person" className={BUTTON_CLASS} onClick={() => setPerson('Ann')}>
        Ann
      </PopoverTrigger>
      <PopoverTrigger controls="person" className={BUTTON_CLASS} onClick={() => setPerson('Bob')}>
        Bob
      </PopoverTrigger>
      <Popover id="person" role="dialog" aria-labelledby="person-name">
        <h3 id="person-name" className="m-0 text-base font-semibold">
          {person}
        </h3>
        <p className="m-0">Joined in 2024.</p>
      </Popover>
    </div>
  );
}
