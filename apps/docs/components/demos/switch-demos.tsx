'use client';

import { Switch } from '@artui/registry';
import { useState } from 'react';

function save(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 1000));
}

export function SwitchUsageDemo() {
  return <Switch label="Email notifications" name="notifications" />;
}

export function SwitchPendingDemo() {
  const [isSaving, setIsSaving] = useState(false);

  async function handleCheckedChange() {
    setIsSaving(true);
    await save();
    setIsSaving(false);
  }

  return <Switch label="Notifications" onCheckedChange={handleCheckedChange} pending={isSaving} />;
}

export function SwitchStateTextDemo() {
  return (
    <div className="grid gap-3 justify-items-start">
      <Switch label="Wi-Fi" defaultChecked stateText />
      <Switch label="Meldingen" stateText={{ on: 'Aan', off: 'Uit' }} />
    </div>
  );
}

export function SwitchStatesDemo() {
  return (
    <div className="grid gap-3 justify-items-start">
      <Switch label="Wi-Fi" />
      <Switch label="Bluetooth" defaultChecked />
      <Switch label="Location (set by your organisation)" defaultChecked disabled />
    </div>
  );
}
