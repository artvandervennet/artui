import { useState } from 'react';

import { ToastProvider } from '@/components/ui/react/toast';
import { toast } from '@/components/ui/toast-element';

function saveDraft() {
  return new Promise((resolve) => setTimeout(resolve, 2000));
}

function SaveDraftButton() {
  const [isNextStepShown, setIsNextStepShown] = useState(false);

  function showNextStep() {
    setIsNextStepShown(true);
  }

  async function handleClick() {
    setIsNextStepShown(false);
    const handle = toast.warning('Saving draft…', { duration: null });
    await saveDraft();
    handle.dismiss();
    await handle.done;
    showNextStep();
  }

  return (
    <>
      <button type="button" onClick={handleClick}>
        Save draft
      </button>
      <output>{isNextStepShown ? 'Next step.' : ''}</output>
    </>
  );
}

export function App() {
  return (
    <ToastProvider>
      <SaveDraftButton />
    </ToastProvider>
  );
}
