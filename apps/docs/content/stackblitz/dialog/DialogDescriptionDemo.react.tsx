import { useState } from 'react';

import { Dialog, DialogTrigger } from '@/components/ui/react/dialog';

export function DeleteAccount() {
  const [open, setOpen] = useState(false);

  function handleDelete() {
    setOpen(false);
  }

  return (
    <>
      <DialogTrigger controls="delete-account" open={open} onClick={() => setOpen(true)}>
        Delete account
      </DialogTrigger>
      <Dialog
        id="delete-account"
        open={open}
        onClose={() => setOpen(false)}
        title="Delete account"
        description="Your data will be permanently removed after 30 days."
      >
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
        <button type="button" onClick={handleDelete}>Delete account</button>
      </Dialog>
    </>
  );
}
