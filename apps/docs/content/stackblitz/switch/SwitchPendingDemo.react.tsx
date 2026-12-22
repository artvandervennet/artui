import { useState } from 'react';

import { Switch } from '@/components/ui/react/switch';

// A stand-in for a request to your server: every third save fails.
let saveCount = 0;
function saveSetting(name: string, value: boolean): Promise<void> {
  saveCount += 1;
  const shouldFail = saveCount % 3 === 0;
  return new Promise((resolve, reject) => {
    setTimeout(() => (shouldFail ? reject(new Error('Network error')) : resolve()), 1200);
  });
}

export function AlertsSetting() {
  const [isOn, setIsOn] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function handleCheckedChange(next: boolean) {
    setIsOn(next);
    setIsSaving(true);
    setMessage('');
    try {
      await saveSetting('alerts', next);
    } catch {
      setIsOn(!next);
      setMessage(`Could not save. Notifications are still ${next ? 'off' : 'on'}.`);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <Switch label="Notifications" checked={isOn} onCheckedChange={handleCheckedChange} pending={isSaving} />
      <p>Every third change fails, to show the roll-back.</p>
      <p role="status">{message}</p>
    </>
  );
}
