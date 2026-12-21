'use client';

import { Popover, PopoverTrigger } from '@artui/registry';
import { useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border border-[var(--artui-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)] cursor-pointer hover:bg-[var(--artui-hover-bg)] transition-colors';

const FIELD_CLASS =
  'min-h-11 px-3 rounded-md border border-[var(--artui-control-border)] bg-[var(--artui-bg)] text-[var(--artui-fg)]';

// The tint alone would not tell pressed from not pressed: a check mark does, and its space is
// kept so the button does not change width.
const TOGGLE_CLASS = `${BUTTON_CLASS} inline-flex items-center gap-1.5 aria-pressed:bg-[var(--artui-selected-bg)]`;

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
  const [note, setNote] = useState('');

  return (
    <div className="flex flex-col items-start gap-2">
      <PopoverTrigger controls="popover-demo-note" className={BUTTON_CLASS}>
        Add a gift note
      </PopoverTrigger>
      <Popover
        id="popover-demo-note"
        role="dialog"
        aria-label="Gift note"
        open={open}
        onOpenChange={setOpen}
      >
        <form
          className="grid gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            setNote(new FormData(event.currentTarget).get('note') as string);
            setOpen(false);
          }}
        >
          <label className="grid gap-1">
            Note
            <input name="note" className={FIELD_CLASS} defaultValue={note} />
          </label>
          <button type="submit" className={BUTTON_CLASS}>
            Save
          </button>
        </form>
      </Popover>
      <p className="m-0" aria-live="polite">
        {note ? `Note: ${note}` : ''}
      </p>
    </div>
  );
}

export function PopoverGroupDemo() {
  const [amount, setAmount] = useState(2);

  return (
    <div>
      <PopoverTrigger controls="popover-demo-amount" className={BUTTON_CLASS}>
        {`Amount: ${amount}`}
      </PopoverTrigger>
      <Popover id="popover-demo-amount" role="group" aria-label="Amount" placement="bottom-end">
        <div className="flex gap-2">
          <button
            type="button"
            className={BUTTON_CLASS}
            aria-label="One less"
            disabled={amount <= 1}
            onClick={() => setAmount(amount - 1)}
          >
            −
          </button>
          <button
            type="button"
            className={BUTTON_CLASS}
            aria-label="One more"
            onClick={() => setAmount(amount + 1)}
          >
            +
          </button>
        </div>
      </Popover>
    </div>
  );
}

const PEOPLE = ['Ann', 'Bob', 'Chloé'];

export function PopoverSharedDemo() {
  const [person, setPerson] = useState('Ann');
  const [following, setFollowing] = useState<string[]>([]);
  const isFollowing = following.includes(person);

  // One panel for every name: the panel anchors to the button pressed.
  return (
    <div className="flex gap-2">
      {PEOPLE.map((name) => (
        <PopoverTrigger
          key={name}
          controls="popover-demo-person"
          className={BUTTON_CLASS}
          onClick={() => setPerson(name)}
        >
          {name}
        </PopoverTrigger>
      ))}
      <Popover id="popover-demo-person" role="dialog" aria-labelledby="popover-demo-person-name">
        <h3 id="popover-demo-person-name" className="m-0 text-base font-semibold">
          {person}
        </h3>
        <p className="m-0">Joined in 2024.</p>
        <button
          type="button"
          className={TOGGLE_CLASS}
          aria-pressed={isFollowing}
          onClick={() =>
            setFollowing(
              isFollowing ? following.filter((name) => name !== person) : [...following, person],
            )
          }
        >
          <span aria-hidden="true" className={isFollowing ? undefined : 'invisible'}>
            ✓
          </span>
          Follow
        </button>
      </Popover>
    </div>
  );
}
