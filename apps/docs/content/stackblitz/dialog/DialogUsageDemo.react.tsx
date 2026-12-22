import { useState } from 'react';

import { Dialog, DialogTrigger } from '@/components/ui/react/dialog';

export function DeleteItemExample() {
  const [isDeleted, setIsDeleted] = useState(false);

  return (
    <>
      <DeleteItem onDelete={() => setIsDeleted(true)} />
      <output>{isDeleted ? 'Item deleted.' : ''}</output>
    </>
  );
}

export function DeleteItem({ onDelete }: { onDelete: () => void }) {
  const [open, setOpen] = useState(false);

  function handleDelete() {
    onDelete();
    setOpen(false);
  }

  return (
    <>
      <DialogTrigger controls="confirm-delete" open={open} onClick={() => setOpen(true)}>
        Delete item
      </DialogTrigger>
      <Dialog id="confirm-delete" open={open} onClose={() => setOpen(false)} title="Confirm deletion">
        <p>This action cannot be undone.</p>
        <button type="button" onClick={() => setOpen(false)}>Cancel</button>
        <button type="button" onClick={handleDelete}>Delete</button>
      </Dialog>
    </>
  );
}
