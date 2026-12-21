'use client';

import { Switch } from '@artui/registry';
import { useState } from 'react';

// The demo's stand-in for a request to the server: every third save fails,
// so the roll-back can be tried.
let saveCount = 0;
function saveSetting(): Promise<void> {
  saveCount += 1;
  const shouldFail = saveCount % 3 === 0;
  return new Promise((resolve, reject) => {
    setTimeout(() => (shouldFail ? reject(new Error('Network error')) : resolve()), 1200);
  });
}

export function SwitchUsageDemo() {
  const [isOn, setIsOn] = useState(false);

  return (
    <div className="grid gap-2 justify-items-start">
      <Switch label="Email notifications" checked={isOn} onCheckedChange={setIsOn} />
      <p className="m-0 text-sm opacity-75">Notifications are {isOn ? 'on' : 'off'}.</p>
    </div>
  );
}

export function SwitchPendingDemo() {
  const [isOn, setIsOn] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState('');

  async function handleCheckedChange(next: boolean) {
    setIsOn(next);
    setIsSaving(true);
    setMessage('');
    try {
      await saveSetting();
    } catch {
      setIsOn(!next);
      setMessage(`Could not save. Notifications are still ${next ? 'off' : 'on'}.`);
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <div className="grid gap-2 justify-items-start">
      <Switch
        label="Notifications"
        checked={isOn}
        onCheckedChange={handleCheckedChange}
        pending={isSaving}
        aria-describedby="pending-demo-hint"
      />
      <p id="pending-demo-hint" className="m-0 text-sm opacity-75">
        Every third change fails, to show the roll-back.
      </p>
      <p role="status" className="m-0 text-sm">
        {message}
      </p>
    </div>
  );
}

export function SwitchStateTextDemo() {
  return (
    <div className="grid gap-3 justify-items-start">
      <Switch label="Wi-Fi" defaultChecked stateText />
      <Switch label="Meldingen" stateText={{ on: 'Aan', off: 'Uit' }} />
    </div>
  );
}

export function SwitchDisabledDemo() {
  return (
    <div className="grid gap-3 justify-items-start">
      <Switch label="Location (set by your organisation)" defaultChecked disabled />
      <Switch label="Bluetooth (not available)" disabled />
    </div>
  );
}
