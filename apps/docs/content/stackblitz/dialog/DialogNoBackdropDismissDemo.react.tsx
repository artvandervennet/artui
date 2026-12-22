import { useState } from 'react';

import { Dialog } from '@/components/ui/react/dialog';

export function RequiredConfirmation() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Continue</button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Required confirmation"
        closeOnBackdropClick={false}
      >
        <p>Please confirm before continuing.</p>
        <button type="button" onClick={() => setOpen(false)}>OK</button>
      </Dialog>
    </>
  );
}
