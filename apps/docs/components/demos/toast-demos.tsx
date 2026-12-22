'use client';

import { toast } from '@artui/registry';
import { useState } from 'react';

// These only call the toast API, as the examples' code does: in its own frame, the first toast
// adds the frame's toaster.

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border-0 bg-fd-primary text-fd-primary-foreground font-medium text-sm cursor-pointer hover:opacity-90 transition-opacity';

export function ToastUsageDemo() {
  return (
    <button type="button" className={BUTTON_CLASS} onClick={() => toast.success('Changes saved.')}>
      Save
    </button>
  );
}

export function ToastFullOptionsDemo() {
  return (
    <button
      type="button"
      className={BUTTON_CLASS}
      onClick={() =>
        toast.show({
          title: 'Profile updated.',
          description: 'Your display name is now visible to collaborators.',
          type: 'success',
          duration: 8000,
        })
      }
    >
      Show toast
    </button>
  );
}

const SAVE_DRAFT_MS = 2000;

export function ToastAwaitingDismissalDemo() {
  const [isNextStepShown, setIsNextStepShown] = useState(false);

  async function handleClick() {
    setIsNextStepShown(false);
    const handle = toast.warning('Saving draft…', { duration: null });
    await new Promise((resolve) => setTimeout(resolve, SAVE_DRAFT_MS));
    handle.dismiss();
    await handle.done;
    setIsNextStepShown(true);
  }

  return (
    <>
      <button type="button" className={BUTTON_CLASS} onClick={handleClick}>
        Save draft
      </button>
      <output className="text-sm text-fd-muted-foreground">
        {isNextStepShown ? 'Next step.' : ''}
      </output>
    </>
  );
}
