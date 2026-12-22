import { useState } from 'react';

import { Dialog, DialogTrigger } from '@/components/ui/react/dialog';

export function DeleteProject() {
  const [open, setOpen] = useState(false);
  const [isDeleted, setIsDeleted] = useState(false);

  function handleOpen() {
    setIsDeleted(false);
    setOpen(true);
  }

  function handleDelete() {
    setIsDeleted(true);
    setOpen(false);
  }

  return (
    <>
      <DialogTrigger controls="delete-project" open={open} onClick={handleOpen}>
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
        <button type="button" onClick={handleDelete}>Delete project</button>
      </Dialog>
      <output>{isDeleted ? 'Project deleted.' : ''}</output>
    </>
  );
}
