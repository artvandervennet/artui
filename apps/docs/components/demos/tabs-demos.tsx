'use client';

import { Tabs } from '@artui/registry';
import { useState } from 'react';

// The stage centres its content in a flex row: the full-width wrapper keeps each tab set as wide
// as it is in a page.

export function TabsUsageDemo() {
  return (
    <div className="w-full">
      <Tabs defaultValue="profile">
        <Tabs.List aria-label="Account settings">
          <Tabs.Tab value="profile">Profile</Tabs.Tab>
          <Tabs.Tab value="security">Security</Tabs.Tab>
          <Tabs.Tab value="notifications">Notifications</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="profile">
          <p>Your name and photo are shown on everything you post.</p>
        </Tabs.Panel>
        <Tabs.Panel value="security">
          <p>Two-factor sign-in is on. You last changed your password in March.</p>
        </Tabs.Panel>
        <Tabs.Panel value="notifications">
          <p>We email you when someone replies to you.</p>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}

export function TabsVerticalDemo() {
  return (
    <div className="w-full">
      <Tabs defaultValue="general" orientation="vertical">
        <Tabs.List aria-label="Project settings">
          <Tabs.Tab value="general">General</Tabs.Tab>
          <Tabs.Tab value="members">Members</Tabs.Tab>
          <Tabs.Tab value="danger">Danger zone</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="general">
          <p>The project name and the URL it is published at.</p>
        </Tabs.Panel>
        <Tabs.Panel value="members">
          <p>Four people can edit this project.</p>
        </Tabs.Panel>
        <Tabs.Panel value="danger">
          <p>Archive or delete the project.</p>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}

export function TabsControlledDemo() {
  const [tab, setTab] = useState('usage');

  return (
    <div className="w-full">
      <Tabs value={tab} onValueChange={setTab} activation="manual">
        <Tabs.List aria-label="Page sections">
          <Tabs.Tab value="usage">Usage</Tabs.Tab>
          <Tabs.Tab value="api">API</Tabs.Tab>
          <Tabs.Tab value="accessibility">Accessibility</Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="usage">
          <p>Install the component and import it once.</p>
        </Tabs.Panel>
        <Tabs.Panel value="api">
          <p>Every attribute, prop and event.</p>
        </Tabs.Panel>
        <Tabs.Panel value="accessibility">
          <p>Keyboard support and the WCAG criteria it meets.</p>
        </Tabs.Panel>
      </Tabs>
      <p className="mt-4 text-sm text-fd-muted-foreground">
        Selected: <code>{tab}</code>
      </p>
    </div>
  );
}

export function TabsDisabledDemo() {
  return (
    <div className="w-full">
      <Tabs defaultValue="invoices">
        <Tabs.List aria-label="Billing">
          <Tabs.Tab value="invoices">Invoices</Tabs.Tab>
          <Tabs.Tab value="payment">Payment method</Tabs.Tab>
          <Tabs.Tab value="tax" disabled>
            Tax reports (Pro)
          </Tabs.Tab>
        </Tabs.List>
        <Tabs.Panel value="invoices">
          <p>No invoices yet.</p>
        </Tabs.Panel>
        <Tabs.Panel value="payment">
          <p>Visa ending in 4242.</p>
        </Tabs.Panel>
        <Tabs.Panel value="tax">
          <p>Available on the Pro plan.</p>
        </Tabs.Panel>
      </Tabs>
    </div>
  );
}
