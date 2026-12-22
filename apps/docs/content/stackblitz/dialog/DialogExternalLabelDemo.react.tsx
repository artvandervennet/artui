import { useState } from 'react';

import { Dialog } from '@/components/ui/react/dialog';

export function AccountSettings() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <h2 id="dialog-heading">Account settings</h2>
      <button type="button" onClick={() => setOpen(true)}>Edit settings</button>

      <Dialog open={open} onClose={() => setOpen(false)} aria-labelledby="dialog-heading">
        <p>Manage your account details.</p>
        <a href="/account">Open account page</a>
      </Dialog>
    </>
  );
}
