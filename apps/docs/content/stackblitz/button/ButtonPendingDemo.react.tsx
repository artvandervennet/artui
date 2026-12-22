import { useState } from 'react';

import { Button } from '@/components/ui/react/button';

// Stands in for a request to your server.
function save(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 1500));
}

export function SaveChanges() {
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function handleSave() {
    setIsSaving(true);
    setMessage('');
    await save();
    setIsSaving(false);
    setMessage('Saved');
  }

  return (
    <>
      <Button pending={isSaving} pendingLabel="Saving changes" onClick={handleSave}>Save changes</Button>
      <p role="status">{message}</p>
    </>
  );
}
