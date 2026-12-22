import { useRef, useState } from 'react';

import { Dialog } from '@/components/ui/react/dialog';

export function CloseEditor() {
  const [open, setOpen] = useState(false);
  const keepEditingRef = useRef<HTMLButtonElement>(null);

  function handleDiscard() {
    setOpen(false);
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>Close editor</button>
      <Dialog
        open={open}
        onClose={() => setOpen(false)}
        title="Unsaved changes"
        initialFocusRef={keepEditingRef}
      >
        <button type="button" onClick={handleDiscard}>Discard changes</button>
        <button type="button" ref={keepEditingRef} onClick={() => setOpen(false)}>Keep editing</button>
      </Dialog>
    </>
  );
}
