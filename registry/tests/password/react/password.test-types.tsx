/**
 * Type-only test file. Run with `tsc --noEmit`: the @ts-expect-error lines
 * MUST produce errors. If TypeScript ever stops flagging them, the safety net
 * is broken and this file fails to compile.
 */

import { createRef } from 'react';

import { Password } from '../../../components/password/react/password';

import type { ReactNode } from 'react';

const noop = (): void => {};

export function ValidUses(): ReactNode {
  return (
    <>
      {/* label */}
      <Password label="Password" autoComplete="current-password" />

      {/* aria-label */}
      <Password aria-label="New password" autoComplete="new-password" />

      {/* aria-labelledby */}
      <Password aria-labelledby="password-label" autoComplete="current-password" />

      {/* one-time code, passkeys */}
      <Password label="Code" autoComplete="one-time-code" />
      <Password label="Password" autoComplete="current-password webauthn" />

      {/* input attributes, a controlled value and a ref */}
      <Password
        ref={createRef<HTMLInputElement>()}
        id="pw"
        label="Password"
        autoComplete="new-password"
        name="password"
        value=""
        onChange={noop}
        minLength={8}
        maxLength={128}
        required
        disabled
        className="field"
        aria-describedby="pw-hint"
        aria-invalid="true"
      />

      {/* every string the user meets */}
      <Password
        label="Wachtwoord"
        autoComplete="current-password"
        toggleLabel="Wachtwoord tonen"
        shownMessage="Wachtwoord zichtbaar"
        hiddenMessage="Wachtwoord verborgen"
      />
    </>
  );
}

export function InvalidUses(): ReactNode {
  return (
    <>
      {/* @ts-expect-error no name: needs label, aria-label or aria-labelledby */}
      <Password autoComplete="current-password" />

      {/* @ts-expect-error label and aria-label are mutually exclusive */}
      <Password label="Password" aria-label="Password" autoComplete="current-password" />

      {/* @ts-expect-error aria-label and aria-labelledby are mutually exclusive */}
      <Password aria-label="Password" aria-labelledby="password-label" autoComplete="current-password" />

      {/* @ts-expect-error autoComplete is required */}
      <Password label="Password" />

      {/* @ts-expect-error autoComplete must be a password value */}
      <Password label="Password" autoComplete="off" />

      {/* @ts-expect-error the type belongs to the component */}
      <Password label="Password" autoComplete="current-password" type="text" />
    </>
  );
}
