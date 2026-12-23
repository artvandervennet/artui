/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Switch } from '../../../components/switch/react/switch';

import type { ReactNode } from 'react';

const noop = (): void => {};

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label, aria-label, aria-labelledby */}
      <Switch label="Notifications" />
      <Switch aria-label="Dark mode" />
      <Switch aria-labelledby="alerts-label" />

      {/* uncontrolled, controlled */}
      <Switch label="Notifications" defaultChecked />
      <Switch label="Notifications" checked={false} onCheckedChange={noop} />
      <Switch label="Notifications" onCheckedChange={noop} />

      {/* pending and the state text */}
      <Switch label="Notifications" checked onCheckedChange={noop} pending />
      <Switch label="Notifications" stateText />
      <Switch label="Meldingen" stateText={{ on: 'Aan', off: 'Uit' }} />

      {/* input attributes and a ref */}
      <Switch
        ref={createRef<HTMLInputElement>()}
        id="alerts"
        label="Notifications"
        name="alerts"
        value="yes"
        required
        disabled
        form="settings"
        className="field"
        aria-describedby="alerts-hint"
        onChange={noop}
        onFocus={noop}
      />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no name: needs label, aria-label or aria-labelledby */}
      <Switch />

      {/* @ts-expect-error label and aria-label are mutually exclusive */}
      <Switch label="Notifications" aria-label="Notifications" />

      {/* @ts-expect-error aria-label and aria-labelledby are mutually exclusive */}
      <Switch aria-label="Notifications" aria-labelledby="alerts-label" />

      {/* @ts-expect-error checked needs onCheckedChange */}
      <Switch label="Notifications" checked />

      {/* @ts-expect-error checked and defaultChecked are mutually exclusive */}
      <Switch label="Notifications" checked onCheckedChange={noop} defaultChecked />

      {/* @ts-expect-error the type belongs to the component */}
      <Switch label="Notifications" type="radio" />

      {/* @ts-expect-error the role belongs to the component */}
      <Switch label="Notifications" role="checkbox" />

      {/* @ts-expect-error the browser reads the state from checked */}
      <Switch label="Notifications" aria-checked="true" />

      {/* @ts-expect-error aria-busy comes from pending */}
      <Switch label="Notifications" aria-busy />

      {/* @ts-expect-error the state text needs both words */}
      <Switch label="Meldingen" stateText={{ on: 'Aan' }} />
    </>
  );
}
