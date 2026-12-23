'use client';

import { ToastProvider, toast } from '@artui/registry';
import { useState } from 'react';

const BUTTON_CLASS =
  'min-h-11 px-4 rounded-md border-0 bg-fd-primary text-fd-primary-foreground font-medium text-sm cursor-pointer hover:opacity-90 transition-opacity';

export function ToastUsageDemo() {
  return (
    <ToastProvider>
      <button
        type="button"
        className={BUTTON_CLASS}
        onClick={() => toast.success('Changes saved.')}
      >
        Save
      </button>
    </ToastProvider>
  );
}

export function ToastTypesDemo() {
  return (
    <ToastProvider>
      <div className="flex flex-wrap justify-center gap-2">
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => toast.info('A new version is available.')}
        >
          Info
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => toast.success('Changes saved.')}
        >
          Success
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => toast.warning('Your session ends in 5 minutes.')}
        >
          Warning
        </button>
        <button
          type="button"
          className={BUTTON_CLASS}
          onClick={() => toast.error('Could not save your changes.')}
        >
          Error
        </button>
      </div>
    </ToastProvider>
  );
}

export function ToastFullOptionsDemo() {
  function showToast() {
    toast.show({
      title: 'Profile updated.',
      description: 'Your display name is now visible to collaborators.',
      type: 'success',
      duration: 8000,
    });
  }

  return (
    <ToastProvider>
      <button type="button" className={BUTTON_CLASS} onClick={showToast}>
        Show toast
      </button>
    </ToastProvider>
  );
}

function saveDraft() {
  return new Promise((resolve) => setTimeout(resolve, 2000));
}

export function ToastAwaitingDismissalDemo() {
  const [isNextStepShown, setIsNextStepShown] = useState(false);

  async function handleClick() {
    setIsNextStepShown(false);
    const handle = toast.warning('Saving draft…', { duration: null });
    await saveDraft();
    handle.dismiss();
    await handle.done;
    setIsNextStepShown(true);
  }

  return (
    <ToastProvider>
      <button type="button" className={BUTTON_CLASS} onClick={handleClick}>
        Save draft
      </button>
      <output className="text-sm text-fd-muted-foreground">
        {isNextStepShown ? 'Next step.' : ''}
      </output>
    </ToastProvider>
  );
}
