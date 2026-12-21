/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST be errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile (because @ts-expect-error
 * without an error is itself an error).
 */

import type { ReactNode } from 'react';

import { Tabs } from '../../../components/tabs/react/tabs';

const content = (
  <>
    <Tabs.List aria-label="Account">
      <Tabs.Tab value="profile">Profile</Tabs.Tab>
      <Tabs.Tab value="security">Security</Tabs.Tab>
    </Tabs.List>
    <Tabs.Panel value="profile">Profile settings</Tabs.Panel>
    <Tabs.Panel value="security">Security settings</Tabs.Panel>
  </>
);

export function ValidUses(): ReactNode {
  return (
    <>
      {/* Uncontrolled: the server HTML shows defaultValue selected. */}
      <Tabs defaultValue="profile">{content}</Tabs>

      {/* Controlled, with every option. */}
      <Tabs
        value="security"
        onValueChange={(value: string) => value}
        orientation="vertical"
        activation="manual"
        className="account-tabs"
      >
        {content}
      </Tabs>

      {/* A tab list named by a visible heading. */}
      <Tabs.List aria-labelledby="account-heading">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
      </Tabs.List>

      {/* A tab with a count beside its label, and a disabled tab. */}
      <Tabs.Tab value="likes">
        Likes <span className="count">3</span>
      </Tabs.Tab>
      <Tabs.Tab value="archive" disabled>
        Archive
      </Tabs.Tab>

      {/* An icon-only tab named by aria-label. */}
      <Tabs.Tab value="search" aria-label="Search">
        <svg aria-hidden="true" />
      </Tabs.Tab>
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error the server HTML needs to know the selected tab: pass value or defaultValue */}
      <Tabs>{content}</Tabs>

      {/* @ts-expect-error value and defaultValue together: pick controlled or uncontrolled */}
      <Tabs value="profile" defaultValue="profile">{content}</Tabs>

      {/* @ts-expect-error orientation is "horizontal" or "vertical" */}
      <Tabs defaultValue="profile" orientation="diagonal">{content}</Tabs>

      {/* @ts-expect-error activation is "automatic" or "manual" */}
      <Tabs defaultValue="profile" activation="hover">{content}</Tabs>

      {/* @ts-expect-error the tab list needs an accessible name */}
      <Tabs.List>
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
      </Tabs.List>

      {/* @ts-expect-error the tab list takes one name source, not both */}
      <Tabs.List aria-label="Account" aria-labelledby="account-heading">
        <Tabs.Tab value="profile">Profile</Tabs.Tab>
      </Tabs.List>

      {/* @ts-expect-error every tab needs a value to pair it with its panel */}
      <Tabs.Tab>Profile</Tabs.Tab>

      {/* @ts-expect-error a tab needs a name: text, aria-label or aria-labelledby */}
      <Tabs.Tab value="profile" />

      {/* @ts-expect-error a tab takes aria-label or aria-labelledby, not both */}
      <Tabs.Tab value="profile" aria-label="Profile" aria-labelledby="profile-label" />

      {/* @ts-expect-error every panel needs the value of its tab */}
      <Tabs.Panel>Profile settings</Tabs.Panel>
    </>
  );
}
